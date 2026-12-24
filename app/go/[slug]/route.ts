import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  buildTrackedOutboundUrl,
  classifyTrafficSource,
  DEFAULT_UTM_CAMPAIGN,
  DEFAULT_UTM_MEDIUM,
  DEFAULT_UTM_SOURCE,
  getDeviceCategory,
  isBotUserAgent,
} from "@/lib/analytics/utm";
import { getAppUrl } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function parseAttributionCookie(raw: string | undefined): {
  source?: string;
  medium?: string;
  campaign?: string;
  referrer?: string;
  landingPath?: string;
} {
  if (!raw) return {};
  try {
    const decoded = decodeURIComponent(raw);
    const parsed = JSON.parse(decoded) as Record<string, unknown>;
    return {
      source: typeof parsed.source === "string" ? parsed.source : undefined,
      medium: typeof parsed.medium === "string" ? parsed.medium : undefined,
      campaign:
        typeof parsed.campaign === "string" ? parsed.campaign : undefined,
      referrer:
        typeof parsed.referrer === "string" ? parsed.referrer : undefined,
      landingPath:
        typeof parsed.landingPath === "string" ? parsed.landingPath : undefined,
    };
  } catch {
    return {};
  }
}

function getCookieValue(cookieHeader: string, name: string): string | undefined {
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) {
      return trimmed.slice(name.length + 1);
    }
  }
  return undefined;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const normalizedSlug = slug.trim().toLowerCase();

  if (!normalizedSlug || !/^[a-z0-9-]+$/.test(normalizedSlug)) {
    return NextResponse.json({ error: "Invalid product slug." }, { status: 400 });
  }

  let client;
  try {
    client = createSupabaseAdminClient();
  } catch {
    client = await createSupabaseServerClient();
  }

  if (!client) {
    return NextResponse.json(
      { error: "Product directory is unavailable." },
      { status: 503 }
    );
  }

  const { data: product, error } = await client
    .from("products")
    .select("id, slug, website_url, publication_status")
    .eq("slug", normalizedSlug)
    .eq("publication_status", "published")
    .maybeSingle();

  if (error || !product || !product.website_url) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  // Strictly validate destination URL from DB (never from query parameters)
  const trackedDestination = buildTrackedOutboundUrl(product.website_url, {
    productSlug: product.slug,
    source: DEFAULT_UTM_SOURCE,
    medium: DEFAULT_UTM_MEDIUM,
    campaign: `${product.slug.replace(/-/g, "_")}_listing` || DEFAULT_UTM_CAMPAIGN,
  });

  if (!trackedDestination) {
    return NextResponse.json(
      { error: "Product website URL is invalid." },
      { status: 400 }
    );
  }

  // Record website_click for non-bot visitors without blocking redirect on failure
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!isBotUserAgent(userAgent)) {
    try {
      const cookieHeader = request.headers.get("cookie") ?? "";
      const rawVid = getCookieValue(cookieHeader, "nl_vid");
      const rawAttr = parseAttributionCookie(
        getCookieValue(cookieHeader, "nl_attr")
      );
      const dayBucket = new Date().toISOString().slice(0, 10);
      const visitorId =
        rawVid && /^[a-zA-Z0-9_-]{8,80}$/.test(rawVid)
          ? rawVid
          : crypto
              .createHash("sha256")
              .update(`${dayBucket}:${userAgent}`)
              .digest("hex")
              .slice(0, 24);

      const refererHeader = request.headers.get("referer") ?? "";
      const currentHost = new URL(getAppUrl()).hostname;
      const attribution = classifyTrafficSource({
        utmSource: rawAttr.source,
        utmMedium: rawAttr.medium,
        utmCampaign: rawAttr.campaign,
        referrer: rawAttr.referrer ?? (refererHeader || null),
        currentHost,
      });

      const deviceType = getDeviceCategory(userAgent);
      const outboundUrl = new URL(trackedDestination);

      const adminWriter = (() => {
        try {
          return createSupabaseAdminClient();
        } catch {
          return client;
        }
      })();

      await adminWriter.from("product_events").insert({
        product_id: product.id,
        product_slug: product.slug,
        event_type: "website_click",
        visitor_key: visitorId,
        referrer: attribution.referrer,
        source: attribution.source,
        medium: attribution.medium,
        campaign:
          attribution.campaign !== "none"
            ? attribution.campaign
            : outboundUrl.searchParams.get("utm_campaign") ??
              DEFAULT_UTM_CAMPAIGN,
        landing_path: rawAttr.landingPath ?? `/products/${product.slug}`,
        device_type: deviceType,
        metadata: {
          traffic_category: attribution.category,
          outbound_source: outboundUrl.searchParams.get("utm_source"),
          outbound_medium: outboundUrl.searchParams.get("utm_medium"),
          outbound_campaign: outboundUrl.searchParams.get("utm_campaign"),
        },
      });
    } catch {
      // Analytics failures must never prevent visitors from reaching the product website.
    }
  }

  const response = NextResponse.redirect(trackedDestination, { status: 307 });
  response.headers.set("Cache-Control", "no-store, max-age=0");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
