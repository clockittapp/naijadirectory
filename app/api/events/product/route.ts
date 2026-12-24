import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  classifyTrafficSource,
  getDeviceCategory,
  isBotUserAgent,
} from "@/lib/analytics/utm";
import { getAppUrl } from "@/lib/env";
import { canAccessAdmin } from "@/lib/permissions/roles";
import { getCurrentSession } from "@/modules/authentication/service";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const productEventSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  productSlug: z.string().trim().min(1).max(160).optional(),
  eventType: z.enum([
    "product_view",
    "product_unique_view",
    "website_click",
    "social_share",
    "copy_link",
  ]),
  visitorId: z.string().trim().min(6).max(120),
  sessionId: z.string().trim().min(4).max(120).optional(),
  referrer: z.string().max(1000).optional().nullable(),
  utmSource: z.string().max(120).optional().nullable(),
  utmMedium: z.string().max(120).optional().nullable(),
  utmCampaign: z.string().max(120).optional().nullable(),
  landingPath: z.string().max(500).optional().nullable(),
  channel: z.string().max(60).optional(),
});

// Lightweight in-memory rate limit (60 events / minute per pseudonymous bucket)
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 60;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(bucketKey: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(bucketKey);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function POST(request: Request) {
  try {
    const userAgent = request.headers.get("user-agent") ?? "";
    if (isBotUserAgent(userAgent)) {
      return NextResponse.json({ recorded: false, reason: "bot_excluded" });
    }

    const body = await request.json();
    const parsed = productEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const rateKey = crypto
      .createHash("sha256")
      .update(v.visitorId)
      .digest("hex")
      .slice(0, 16);
    if (!checkRateLimit(rateKey)) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }

    // Exclude admin activity from human engagement metrics
    try {
      const session = await getCurrentSession();
      if (canAccessAdmin(session?.profile?.role)) {
        return NextResponse.json({ recorded: false, reason: "admin_excluded" });
      }
    } catch {
      // Continue safely if session check fails
    }

    let writer;
    try {
      writer = createSupabaseAdminClient();
    } catch {
      writer = await createSupabaseServerClient();
    }
    if (!writer) {
      return NextResponse.json({ recorded: false, mode: "preview" });
    }

    const currentHost = new URL(getAppUrl()).hostname;
    const attribution = classifyTrafficSource({
      utmSource: v.utmSource,
      utmMedium: v.utmMedium,
      utmCampaign: v.utmCampaign,
      referrer: v.referrer,
      currentHost,
    });
    const deviceType = getDeviceCategory(userAgent);

    const { error } = await writer.from("product_events").insert({
      product_id: v.productId,
      product_slug: v.productSlug ?? null,
      event_type: v.eventType,
      visitor_key: v.visitorId,
      session_id: v.sessionId ?? null,
      referrer: attribution.referrer,
      source: attribution.source,
      medium: attribution.medium,
      campaign: attribution.campaign,
      landing_path: v.landingPath ?? null,
      device_type: deviceType,
      metadata: {
        traffic_category: attribution.category,
        ...(v.channel ? { share_channel: v.channel } : {}),
      },
    });

    if (error) {
      return NextResponse.json({ recorded: false }, { status: 202 });
    }

    return NextResponse.json({ recorded: true });
  } catch {
    return NextResponse.json({ error: "Malformed request" }, { status: 400 });
  }
}
