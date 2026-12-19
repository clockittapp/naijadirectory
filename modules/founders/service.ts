import { sanitizeProfileUpdateInput } from "@/lib/permissions/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  FounderProductEditInput,
  FounderProfileInput,
  ProductUpdateInput,
} from "@/lib/validation/founders";
import { DEV_PREVIEW_PRODUCT_DETAILS } from "@/modules/products/dev-preview";
import type { ProductSummary } from "@/types/domain";

export interface PublicFounderProfile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  website_url: string | null;
  social_links: Record<string, string>;
  products: ProductSummary[];
  source: "supabase" | "dev_preview";
}

export interface ProductAnalyticsSummary {
  productId: string;
  productName: string;
  productSlug: string;
  detailViews: number;
  outboundClicks: number;
  votes: number;
  shares: number;
}

const DEV_PREVIEW_FOUNDERS: PublicFounderProfile[] = [
  {
    id: "founder-1",
    username: "shola",
    display_name: "Shola Akinlade",
    avatar_url: null,
    bio: "Co-founder & CEO at Paystack. Building payments infrastructure for Africa.",
    location: "Lagos, Nigeria",
    website_url: "https://paystack.com",
    social_links: { x: "shola" },
    products: DEV_PREVIEW_PRODUCT_DETAILS.filter((p) => p.slug === "paystack"),
    source: "dev_preview",
  },
  {
    id: "founder-2",
    username: "lodgehere_team",
    display_name: "LodgeHere Team",
    avatar_url: null,
    bio: "Making student accommodation discovery transparent across Nigerian campuses.",
    location: "Nsukka & Lagos, Nigeria",
    website_url: "https://example.com/lodgehere",
    social_links: {},
    products: DEV_PREVIEW_PRODUCT_DETAILS.filter((p) => p.slug === "lodgehere"),
    source: "dev_preview",
  },
  {
    id: "founder-3",
    username: "kelvin_bumpa",
    display_name: "Kelvin Umechukwu",
    avatar_url: null,
    bio: "Co-founder & CEO at Bumpa. Empowering Nigerian SMEs with mobile-first commerce tools.",
    location: "Lagos, Nigeria",
    website_url: "https://getbumpa.com",
    social_links: {},
    products: DEV_PREVIEW_PRODUCT_DETAILS.filter((p) => p.slug === "bumpa"),
    source: "dev_preview",
  },
];

/**
 * Strips any private fields before returning founder profiles to public routes.
 */
export function toPublicFounderSummary(row: {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  website_url: string | null;
  social_links: Record<string, string> | null;
}): Omit<PublicFounderProfile, "products" | "source"> {
  return {
    id: row.id,
    username: row.username,
    display_name: row.display_name,
    avatar_url: row.avatar_url,
    bio: row.bio,
    location: row.location,
    website_url: row.website_url,
    social_links: row.social_links ?? {},
  };
}

export async function getPublicFounders(): Promise<PublicFounderProfile[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return DEV_PREVIEW_FOUNDERS;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, avatar_url, bio, location, website_url, social_links"
    )
    .in("role", ["founder", "admin", "moderator"])
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data || data.length === 0) {
    return DEV_PREVIEW_FOUNDERS;
  }

  return data.map((row) => ({
    ...toPublicFounderSummary(row),
    products: [],
    source: "supabase" as const,
  }));
}

export async function getPublicFounderByUsername(
  username: string
): Promise<PublicFounderProfile | null> {
  const normalized = username.trim().toLowerCase();
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return (
      DEV_PREVIEW_FOUNDERS.find((f) => f.username === normalized) ?? null
    );
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, avatar_url, bio, location, website_url, social_links"
    )
    .eq("username", normalized)
    .maybeSingle();

  if (error || !profile) {
    return (
      DEV_PREVIEW_FOUNDERS.find((f) => f.username === normalized) ?? null
    );
  }

  const { data: ownerships } = await supabase
    .from("product_owners")
    .select(
      `
      products:product_id (
        id, name, slug, tagline, website_url, logo_url,
        pricing_model, platforms, availability_status,
        nigerian_connection_type, verification_status, publication_status, is_featured,
        categories:primary_category_id (name, slug)
      )
    `
    )
    .eq("profile_id", profile.id)
    .eq("verification_status", "verified");

  const products: ProductSummary[] = [];
  if (ownerships) {
    for (const row of ownerships as unknown as {
      products: {
        id: string;
        name: string;
        slug: string;
        tagline: string;
        website_url: string;
        logo_url: string | null;
        pricing_model: ProductSummary["pricing_model"];
        platforms: string[];
        availability_status: ProductSummary["availability_status"];
        nigerian_connection_type: ProductSummary["nigerian_connection_type"];
        verification_status: ProductSummary["verification_status"];
        publication_status: ProductSummary["publication_status"];
        is_featured: boolean;
        categories: { name: string; slug: string } | null;
      } | null;
    }[]) {
      const p = row.products;
      if (p && p.publication_status === "published") {
        products.push({
          id: p.id,
          name: p.name,
          slug: p.slug,
          tagline: p.tagline,
          website_url: p.website_url,
          logo_url: p.logo_url,
          category_name: p.categories?.name ?? "SaaS",
          category_slug: p.categories?.slug ?? "saas",
          pricing_model: p.pricing_model,
          platforms: p.platforms ?? ["web"],
          availability_status: p.availability_status,
          nigerian_connection_type: p.nigerian_connection_type,
          verification_status: p.verification_status,
          publication_status: p.publication_status,
          is_featured: p.is_featured,
          vote_count: 0,
        });
      }
    }
  }

  return {
    ...toPublicFounderSummary(profile),
    products,
    source: "supabase",
  };
}

export async function updateFounderProfile(
  userId: string,
  input: FounderProfileInput
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const socialLinks: Record<string, string> = {};
  if (input.xHandle) socialLinks.x = input.xHandle.replace(/^@/, "");
  if (input.linkedinUrl) socialLinks.linkedin = input.linkedinUrl;
  if (input.githubHandle) socialLinks.github = input.githubHandle.replace(/^@/, "");

  const safePayload = sanitizeProfileUpdateInput({
    display_name: input.displayName,
    username: input.username,
    bio: input.bio || null,
    location: input.location || null,
    website_url: input.websiteUrl || null,
    social_links: socialLinks,
  });

  const { error } = await supabase
    .from("profiles")
    .update(safePayload)
    .eq("id", userId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function isVerifiedProductOwner(
  userId: string,
  productId: string
): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;

  const { data } = await supabase
    .from("product_owners")
    .select("id")
    .eq("product_id", productId)
    .eq("profile_id", userId)
    .eq("verification_status", "verified")
    .maybeSingle();

  return Boolean(data);
}

export async function updateOwnedProduct(
  userId: string,
  input: FounderProductEditInput
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const isOwner = await isVerifiedProductOwner(userId, input.productId);
  if (!isOwner) {
    return {
      ok: false,
      error: "You are not an authorised owner of this product.",
    };
  }

  const { error } = await supabase
    .from("products")
    .update({
      tagline: input.tagline,
      short_description: input.shortDescription,
      full_description: input.fullDescription,
      pricing_model: input.pricingModel,
      availability_status: input.availabilityStatus,
      platforms: input.platforms,
    })
    .eq("id", input.productId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function publishProductUpdate(
  userId: string,
  input: ProductUpdateInput
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const isOwner = await isVerifiedProductOwner(userId, input.productId);
  if (!isOwner) {
    return {
      ok: false,
      error: "You are not an authorised owner of this product.",
    };
  }

  const { error } = await supabase.from("product_updates").insert({
    product_id: input.productId,
    created_by: userId,
    title: input.title,
    body: input.body,
    status: "published",
    published_at: new Date().toISOString(),
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function getOwnedProductsForFounder(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("product_owners")
    .select(
      `
      product_id,
      ownership_role,
      products:product_id (
        id, name, slug, tagline, short_description, full_description,
        pricing_model, availability_status, platforms, publication_status, verification_status
      )
    `
    )
    .eq("profile_id", userId)
    .eq("verification_status", "verified");

  return (data ?? [])
    .map((row: Record<string, unknown>) => row.products)
    .filter(Boolean) as {
    id: string;
    name: string;
    slug: string;
    tagline: string;
    short_description: string;
    full_description: string;
    pricing_model: string;
    availability_status: string;
    platforms: string[];
    publication_status: string;
    verification_status: string;
  }[];
}

export async function getFounderAnalytics(
  userId: string
): Promise<ProductAnalyticsSummary[]> {
  const owned = await getOwnedProductsForFounder(userId);
  if (owned.length === 0) return [];

  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const productIds = owned.map((p) => p.id);
  const { data: events } = await supabase
    .from("product_events")
    .select("product_id, event_type")
    .in("product_id", productIds);

  return owned.map((product) => {
    const productEvents = (events ?? []).filter(
      (e: { product_id: string; event_type: string }) =>
        e.product_id === product.id
    );
    return {
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      detailViews: productEvents.filter((e) => e.event_type === "detail_view")
        .length,
      outboundClicks: productEvents.filter(
        (e) => e.event_type === "outbound_click"
      ).length,
      votes: productEvents.filter((e) => e.event_type === "vote").length,
      shares: productEvents.filter((e) => e.event_type === "share").length,
    };
  });
}
