import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/modules/admin/audit";

export const SPONSORED_SLOT_SECTION_KEY = "homepage_sponsored_slot";

export interface SponsoredSlotData {
  badgeText: string;
  labelText: string;
  title: string;
  description: string;
  logoUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  isActive: boolean;
}

export const DEFAULT_SPONSORED_SLOT: SponsoredSlotData = {
  badgeText: "Sponsored",
  labelText: "Featured Product",
  title: "LodgeHere — Accommodation Discovery Platform",
  description:
    "LodgeHere makes finding your next place easier by connecting people with available accommodation and property owners in one convenient platform.",
  logoUrl: "/images/sponsored/lodgehere-logo.png",
  ctaLabel: "Visit LodgeHere",
  ctaUrl: "https://www.lodgehere.com.ng/",
  isActive: true,
};

export const SponsoredSlotSchema = z.object({
  badgeText: z.string().trim().min(1, "Badge text is required").max(40),
  labelText: z.string().trim().max(60).default("Featured Product"),
  title: z.string().trim().min(2, "Title is required").max(160),
  description: z.string().trim().min(5, "Description is required").max(400),
  logoUrl: z
    .string()
    .trim()
    .min(1, "Logo URL is required")
    .refine(
      (val) => val.startsWith("/") || /^https?:\/\//i.test(val),
      "Logo URL must start with / or http(s)://"
    ),
  ctaLabel: z.string().trim().min(1, "CTA label is required").max(50),
  ctaUrl: z
    .string()
    .trim()
    .min(1, "CTA URL is required")
    .refine(
      (val) => val.startsWith("/") || /^https?:\/\//i.test(val),
      "CTA URL must start with / or http(s)://"
    ),
  isActive: z.boolean().default(true),
});

function parseContentToSlot(
  content: Record<string, unknown> | null | undefined,
  isPublished: boolean
): SponsoredSlotData {
  const c = content ?? {};
  return {
    badgeText:
      typeof c.badgeText === "string" && c.badgeText.trim()
        ? c.badgeText
        : DEFAULT_SPONSORED_SLOT.badgeText,
    labelText:
      typeof c.labelText === "string"
        ? c.labelText
        : DEFAULT_SPONSORED_SLOT.labelText,
    title:
      typeof c.title === "string" && c.title.trim()
        ? c.title
        : DEFAULT_SPONSORED_SLOT.title,
    description:
      typeof c.description === "string" && c.description.trim()
        ? c.description
        : DEFAULT_SPONSORED_SLOT.description,
    logoUrl:
      typeof c.logoUrl === "string" && c.logoUrl.trim()
        ? c.logoUrl
        : DEFAULT_SPONSORED_SLOT.logoUrl,
    ctaLabel:
      typeof c.ctaLabel === "string" && c.ctaLabel.trim()
        ? c.ctaLabel
        : DEFAULT_SPONSORED_SLOT.ctaLabel,
    ctaUrl:
      typeof c.ctaUrl === "string" && c.ctaUrl.trim()
        ? c.ctaUrl
        : DEFAULT_SPONSORED_SLOT.ctaUrl,
    isActive: isPublished,
  };
}

/**
 * Loads the active homepage sponsored slot.
 * Returns DEFAULT_SPONSORED_SLOT if not yet configured in DB, or null if explicitly disabled.
 */
export async function getHomepageSponsoredSlot(): Promise<SponsoredSlotData | null> {
  let client;
  try {
    client = createSupabaseAdminClient();
  } catch {
    client = await createSupabaseServerClient();
  }

  if (!client) {
    return DEFAULT_SPONSORED_SLOT;
  }

  const { data, error } = await client
    .from("site_content")
    .select("content, is_published")
    .eq("section_key", SPONSORED_SLOT_SECTION_KEY)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_SPONSORED_SLOT;
  }

  if (!data.is_published) {
    return null;
  }

  return parseContentToSlot(
    data.content as Record<string, unknown> | null,
    Boolean(data.is_published)
  );
}

/**
 * Loads the sponsored slot for the admin editor (including when hidden/disabled).
 */
export async function getHomepageSponsoredSlotForAdmin(): Promise<SponsoredSlotData> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return DEFAULT_SPONSORED_SLOT;
  }

  const { data, error } = await adminClient
    .from("site_content")
    .select("content, is_published")
    .eq("section_key", SPONSORED_SLOT_SECTION_KEY)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_SPONSORED_SLOT;
  }

  return parseContentToSlot(
    data.content as Record<string, unknown> | null,
    Boolean(data.is_published)
  );
}

/**
 * Upserts the homepage sponsored placement slot inside site_content.
 */
export async function saveHomepageSponsoredSlot(params: {
  actorUserId: string;
  input: SponsoredSlotData;
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = SponsoredSlotSchema.safeParse(params.input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid sponsored slot input.",
    };
  }

  const v = parsed.data;
  const adminClient = createSupabaseAdminClient();

  const { error } = await adminClient.from("site_content").upsert(
    {
      section_key: SPONSORED_SLOT_SECTION_KEY,
      title: "Homepage Sponsored Placement",
      content: {
        badgeText: v.badgeText,
        labelText: v.labelText,
        title: v.title,
        description: v.description,
        logoUrl: v.logoUrl,
        ctaLabel: v.ctaLabel,
        ctaUrl: v.ctaUrl,
      },
      is_published: v.isActive,
      updated_by: params.actorUserId,
    },
    { onConflict: "section_key" }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "sponsored_slot_updated",
    targetType: "site_content",
    notes: `${v.title} (${v.isActive ? "active" : "hidden"})`,
  });

  return { ok: true };
}
