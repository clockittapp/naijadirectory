import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AvailabilityStatus,
  Category,
  NigerianConnectionType,
  PricingModel,
  ProductSummary,
  PublicationStatus,
  VerificationStatus,
} from "@/types/domain";

interface ProductQueryRow {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  website_url: string;
  logo_url: string | null;
  pricing_model: PricingModel;
  platforms: string[];
  availability_status: AvailabilityStatus;
  nigerian_connection_type: NigerianConnectionType;
  verification_status: VerificationStatus;
  publication_status: PublicationStatus;
  is_featured: boolean;
  categories:
    | { name: string; slug: string }
    | { name: string; slug: string }[]
    | null;
  product_votes: { count: number }[] | null;
  launches: { status: string }[] | null;
}

export interface DashboardStats {
  productCount: number;
  launchCount: number;
}

export interface AdminConsoleStats {
  pendingSubmissions: number;
  pendingVerifications: number;
  auditLogCount: number;
}

/**
 * Fetches active directory categories ordered by sort_order.
 */
export async function getActiveCategories(): Promise<Category[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, description, icon, is_active, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data as Category[];
}

/**
 * Fetches published products with their primary category, vote count, and active launch status.
 */
export async function getPublishedProducts(limit = 12): Promise<ProductSummary[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id,
      name,
      slug,
      tagline,
      website_url,
      logo_url,
      pricing_model,
      platforms,
      availability_status,
      nigerian_connection_type,
      verification_status,
      publication_status,
      is_featured,
      categories:primary_category_id ( name, slug ),
      product_votes ( count ),
      launches ( status )
    `
    )
    .eq("publication_status", "published")
    .order("is_featured", { ascending: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(limit);

  if (error || !data) {
    return [];
  }

  return (data as ProductQueryRow[]).map((row) => {
    const category = Array.isArray(row.categories)
      ? row.categories[0]
      : row.categories;
    const voteCount = row.product_votes?.[0]?.count ?? 0;
    const isLaunchingNow = (row.launches ?? []).some(
      (launch) => launch.status === "published"
    );

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      tagline: row.tagline,
      website_url: row.website_url,
      logo_url: row.logo_url,
      category_name: category?.name ?? "Uncategorized",
      category_slug: category?.slug ?? "uncategorized",
      pricing_model: row.pricing_model,
      platforms: row.platforms ?? [],
      availability_status: row.availability_status,
      nigerian_connection_type: row.nigerian_connection_type,
      verification_status: row.verification_status,
      publication_status: row.publication_status,
      is_featured: row.is_featured,
      vote_count: voteCount,
      is_launching_now: isLaunchingNow,
    };
  });
}

/**
 * Fetches owned product and launch counts for the signed-in user's dashboard.
 */
export async function getDashboardStats(profileId: string): Promise<DashboardStats> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { productCount: 0, launchCount: 0 };
  }

  const [productsRes, launchesRes] = await Promise.all([
    supabase
      .from("product_owners")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", profileId),
    supabase
      .from("launches")
      .select("id", { count: "exact", head: true })
      .eq("submitted_by", profileId),
  ]);

  return {
    productCount: productsRes.count ?? 0,
    launchCount: launchesRes.count ?? 0,
  };
}

/**
 * Fetches moderation and audit counts for the admin console.
 */
export async function getAdminConsoleStats(): Promise<AdminConsoleStats> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      pendingSubmissions: 0,
      pendingVerifications: 0,
      auditLogCount: 0,
    };
  }

  const [submissionsRes, verificationsRes, auditRes] = await Promise.all([
    supabase
      .from("product_submissions")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "under_review"]),
    supabase
      .from("verification_records")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase.from("audit_logs").select("id", { count: "exact", head: true }),
  ]);

  return {
    pendingSubmissions: submissionsRes.count ?? 0,
    pendingVerifications: verificationsRes.count ?? 0,
    auditLogCount: auditRes.count ?? 0,
  };
}
