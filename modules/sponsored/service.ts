import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/modules/admin/audit";

export const SPONSORED_SLOT_SECTION_KEY = "homepage_sponsored_slot";

export interface SponsoredSlotItem {
  id: string;
  badgeText: string;
  labelText: string;
  title: string;
  description: string;
  logoUrl: string;
  ctaLabel: string;
  ctaUrl: string;
  isActive: boolean;
}

export const DEFAULT_SPONSORED_SLOT: SponsoredSlotItem = {
  id: "default-lodgehere",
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

export const SponsoredSlotItemSchema = z.object({
  id: z.string().trim().min(1, "Placement ID is required").max(80),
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

function normalizeItem(
  raw: Record<string, unknown>,
  fallbackActive: boolean,
  fallbackId: string
): SponsoredSlotItem {
  return {
    id:
      typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : fallbackId,
    badgeText:
      typeof raw.badgeText === "string" && raw.badgeText.trim()
        ? raw.badgeText
        : DEFAULT_SPONSORED_SLOT.badgeText,
    labelText:
      typeof raw.labelText === "string"
        ? raw.labelText
        : DEFAULT_SPONSORED_SLOT.labelText,
    title:
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title
        : DEFAULT_SPONSORED_SLOT.title,
    description:
      typeof raw.description === "string" && raw.description.trim()
        ? raw.description
        : DEFAULT_SPONSORED_SLOT.description,
    logoUrl:
      typeof raw.logoUrl === "string" && raw.logoUrl.trim()
        ? raw.logoUrl
        : DEFAULT_SPONSORED_SLOT.logoUrl,
    ctaLabel:
      typeof raw.ctaLabel === "string" && raw.ctaLabel.trim()
        ? raw.ctaLabel
        : DEFAULT_SPONSORED_SLOT.ctaLabel,
    ctaUrl:
      typeof raw.ctaUrl === "string" && raw.ctaUrl.trim()
        ? raw.ctaUrl
        : DEFAULT_SPONSORED_SLOT.ctaUrl,
    isActive:
      typeof raw.isActive === "boolean" ? raw.isActive : fallbackActive,
  };
}

/**
 * Parses site_content JSON into a normalized array of sponsored placements.
 * Supports both the new `{ items: [...] }` shape (including empty `[]`) and
 * the legacy single-object shape.
 */
export function parseSponsoredContent(
  content: Record<string, unknown> | null | undefined,
  isPublished: boolean
): SponsoredSlotItem[] {
  const c = content ?? {};
  if (Array.isArray(c.items)) {
    return c.items
      .filter(
        (entry): entry is Record<string, unknown> =>
          typeof entry === "object" && entry !== null && !Array.isArray(entry)
      )
      .map((entry, idx) =>
        normalizeItem(entry, isPublished, `sponsored-${idx + 1}`)
      );
  }

  return [normalizeItem(c, isPublished, DEFAULT_SPONSORED_SLOT.id)];
}

/**
 * Loads active homepage sponsored placements.
 * Falls back to [DEFAULT_SPONSORED_SLOT] only when no site_content row exists yet.
 */
export async function getHomepageSponsoredSlots(): Promise<SponsoredSlotItem[]> {
  let client;
  try {
    client = createSupabaseAdminClient();
  } catch {
    client = await createSupabaseServerClient();
  }

  if (!client) {
    return [DEFAULT_SPONSORED_SLOT];
  }

  const { data, error } = await client
    .from("site_content")
    .select("content, is_published")
    .eq("section_key", SPONSORED_SLOT_SECTION_KEY)
    .maybeSingle();

  if (error || !data) {
    return [DEFAULT_SPONSORED_SLOT];
  }

  if (!data.is_published) {
    return [];
  }

  const items = parseSponsoredContent(
    data.content as Record<string, unknown> | null,
    Boolean(data.is_published)
  );
  return items.filter((item) => item.isActive);
}

/**
 * Loads all sponsored placements for the admin editor (including hidden/paused).
 */
export async function getHomepageSponsoredSlotsForAdmin(): Promise<
  SponsoredSlotItem[]
> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return [DEFAULT_SPONSORED_SLOT];
  }

  const { data, error } = await adminClient
    .from("site_content")
    .select("content, is_published")
    .eq("section_key", SPONSORED_SLOT_SECTION_KEY)
    .maybeSingle();

  if (error || !data) {
    return [DEFAULT_SPONSORED_SLOT];
  }

  return parseSponsoredContent(
    data.content as Record<string, unknown> | null,
    Boolean(data.is_published)
  );
}

/**
 * Validates and persists the full list of homepage sponsored placements inside site_content.
 */
export async function saveHomepageSponsoredSlots(params: {
  actorUserId: string;
  items: SponsoredSlotItem[];
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = z.array(SponsoredSlotItemSchema).safeParse(params.items);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Invalid sponsored placement data.",
    };
  }

  const items = parsed.data;
  const activeCount = items.filter((item) => item.isActive).length;
  const adminClient = createSupabaseAdminClient();

  const { error } = await adminClient.from("site_content").upsert(
    {
      section_key: SPONSORED_SLOT_SECTION_KEY,
      title: "Homepage Sponsored Placements",
      content: { items },
      is_published: activeCount > 0,
      updated_by: params.actorUserId,
    },
    { onConflict: "section_key" }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "sponsored_slots_updated",
    targetType: "site_content",
    notes: `${items.length} placement(s), ${activeCount} active`,
  });

  return { ok: true };
}
