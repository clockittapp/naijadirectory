import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Category, ProductSummary } from "@/types/domain";
import { DEV_PREVIEW_CATEGORIES } from "./dev-preview";
import type {
  DirectoryOverview,
  DirectorySortView,
  ExploreFilters,
  PaginatedProductsResult,
  ProductDetail,
} from "./types";

const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 24;
const RATING_DISPLAY_THRESHOLD = 3;

export function filterAndSortProducts(
  products: ProductDetail[],
  filters: ExploreFilters
): PaginatedProductsResult & { source: "supabase" | "dev_preview" } {
  const query = filters.q?.trim().toLowerCase() ?? "";
  const categorySlug = filters.category?.trim().toLowerCase() ?? "";
  const pricing = filters.pricing;
  const platform = filters.platform?.trim().toLowerCase() ?? "";
  const availability = filters.availability;
  const sort: DirectorySortView = filters.sort ?? "trending";

  const pageSize = Math.min(
    Math.max(filters.pageSize ?? DEFAULT_PAGE_SIZE, 1),
    MAX_PAGE_SIZE
  );
  const page = Math.max(filters.page ?? 1, 1);

  let filtered = products.filter(
    (item) => item.publication_status === "published"
  );

  if (query) {
    filtered = filtered.filter((item) => {
      const haystack = [
        item.name,
        item.tagline,
        item.short_description,
        item.category_name,
        ...item.tags.map((t) => t.name),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }

  if (categorySlug && categorySlug !== "all") {
    filtered = filtered.filter((item) => item.category_slug === categorySlug);
  }

  if (pricing) {
    filtered = filtered.filter((item) => item.pricing_model === pricing);
  }

  if (platform) {
    filtered = filtered.filter((item) =>
      item.platforms.map((p) => p.toLowerCase()).includes(platform)
    );
  }

  if (availability) {
    filtered = filtered.filter((item) => item.availability_status === availability);
  }

  if (sort === "featured") {
    filtered = filtered.filter((item) => item.is_featured);
  } else if (sort === "launching_now") {
    filtered = filtered.filter((item) => item.is_launching_now);
  }

  const sorted = [...filtered].sort((a, b) => {
    switch (sort) {
      case "newest":
        return (
          new Date(b.published_at ?? 0).getTime() -
          new Date(a.published_at ?? 0).getTime()
        );
      case "most_upvoted":
        return b.vote_count - a.vote_count;
      case "highest_rated": {
        const ratingA =
          a.rating_count >= RATING_DISPLAY_THRESHOLD && a.rating_average
            ? a.rating_average
            : 0;
        const ratingB =
          b.rating_count >= RATING_DISPLAY_THRESHOLD && b.rating_average
            ? b.rating_average
            : 0;
        return ratingB - ratingA || b.vote_count - a.vote_count;
      }
      case "recently_updated":
        return (
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
        );
      case "featured":
      case "launching_now":
      case "trending":
      default: {
        // Trending hypothesis (PRD Section 11.2): 4*V + recency boost
        const scoreA =
          a.vote_count * 4 + (a.is_launching_now ? 40 : 0);
        const scoreB =
          b.vote_count * 4 + (b.is_launching_now ? 40 : 0);
        return scoreB - scoreA;
      }
    }
  });

  const total = sorted.length;
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * pageSize;

  return {
    items: sorted.slice(offset, offset + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
    source: products[0]?.source ?? "supabase",
  };
}

export async function getActiveCategories(
  client?: SupabaseClient
): Promise<Category[]> {
  const supabase = client ?? (await createSupabaseServerClient());
  if (!supabase) {
    return client ? [] : DEV_PREVIEW_CATEGORIES;
  }

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error || !data || data.length === 0) {
    return client ? [] : DEV_PREVIEW_CATEGORIES;
  }

  return data as Category[];
}

interface SupabaseProductRow {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  short_description: string;
  full_description: string;
  website_url: string;
  logo_url: string | null;
  pricing_model: ProductDetail["pricing_model"];
  platforms: string[];
  availability_status: ProductDetail["availability_status"];
  nigerian_connection_type: ProductDetail["nigerian_connection_type"];
  nigerian_connection_description: string;
  verification_status: ProductDetail["verification_status"];
  publication_status: ProductDetail["publication_status"];
  is_featured: boolean;
  published_at: string | null;
  updated_at: string;
  categories: { name: string; slug: string } | null;
  product_votes: { count: number }[] | null;
}

function mapSupabaseRowToDetail(row: SupabaseProductRow): ProductDetail {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    tagline: row.tagline,
    short_description: row.short_description,
    full_description: row.full_description,
    website_url: row.website_url,
    logo_url: row.logo_url,
    category_name: row.categories?.name ?? "Uncategorized",
    category_slug: row.categories?.slug ?? "uncategorized",
    pricing_model: row.pricing_model,
    platforms: row.platforms ?? ["web"],
    availability_status: row.availability_status,
    nigerian_connection_type: row.nigerian_connection_type,
    nigerian_connection_description: row.nigerian_connection_description,
    verification_status: row.verification_status,
    publication_status: row.publication_status,
    is_featured: row.is_featured,
    vote_count: row.product_votes?.[0]?.count ?? 0,
    is_launching_now: false,
    published_at: row.published_at,
    updated_at: row.updated_at,
    tags: [],
    images: [],
    founders: [],
    rating_average: null,
    rating_count: 0,
    active_launch: null,
    source: "supabase",
  };
}

export async function fetchPublishedCatalog(
  client?: SupabaseClient
): Promise<ProductDetail[]> {
  const supabase = client ?? (await createSupabaseServerClient());
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id, name, slug, tagline, short_description, full_description,
      website_url, logo_url, pricing_model, platforms, availability_status,
      nigerian_connection_type, nigerian_connection_description,
      verification_status, publication_status, is_featured,
      published_at, updated_at,
      categories:primary_category_id (name, slug),
      product_votes (count)
    `
    )
    .eq("publication_status", "published")
    .order("published_at", { ascending: false })
    .limit(200);

  if (error || !data || data.length === 0) {
    return [];
  }

  return (data as unknown as SupabaseProductRow[]).map(mapSupabaseRowToDetail);
}

export async function getDirectoryOverview(): Promise<DirectoryOverview> {
  const [categories, catalog] = await Promise.all([
    getActiveCategories(),
    fetchPublishedCatalog(),
  ]);

  const source = catalog[0]?.source ?? "supabase";

  return {
    categories,
    trending: filterAndSortProducts(catalog, { sort: "trending", pageSize: 6 })
      .items,
    newest: filterAndSortProducts(catalog, { sort: "newest", pageSize: 4 })
      .items,
    launching: filterAndSortProducts(catalog, {
      sort: "launching_now",
      pageSize: 4,
    }).items,
    featured: filterAndSortProducts(catalog, { sort: "featured", pageSize: 4 })
      .items,
    source,
  };
}

export async function searchDirectoryProducts(
  filters: ExploreFilters,
  client?: SupabaseClient
): Promise<PaginatedProductsResult> {
  const catalog = await fetchPublishedCatalog(client);
  return filterAndSortProducts(catalog, filters);
}

export async function getPublishedProductBySlug(
  slug: string,
  client?: SupabaseClient
): Promise<{ product: ProductDetail | null; related: ProductSummary[] }> {
  const catalog = await fetchPublishedCatalog(client);
  const product = catalog.find((item) => item.slug === slug) ?? null;

  if (!product) {
    return { product: null, related: [] };
  }

  const related = catalog
    .filter(
      (item) =>
        item.id !== product.id && item.category_slug === product.category_slug
    )
    .slice(0, 3);

  return { product, related };
}

export async function getAllPublishedSlugs(): Promise<string[]> {
  const catalog = await fetchPublishedCatalog();
  return catalog.map((item) => item.slug);
}

export type FeaturedPlacementType =
  | "homepage_featured"
  | "product_of_the_day"
  | "weekly_spotlight";

export interface ActiveFeaturedPlacement {
  id: string;
  placement_type: FeaturedPlacementType;
  title: string | null;
  note: string | null;
  sort_order: number;
  starts_at: string;
  ends_at: string | null;
  product: ProductSummary;
}

export function isFeaturedPlacementCurrentlyActive(
  placement: {
    is_active: boolean;
    starts_at: string;
    ends_at: string | null;
  },
  now = new Date()
): boolean {
  if (!placement.is_active) return false;
  const startsAtMs = new Date(placement.starts_at).getTime();
  if (Number.isFinite(startsAtMs) && startsAtMs > now.getTime()) {
    return false;
  }
  if (placement.ends_at) {
    const endsAtMs = new Date(placement.ends_at).getTime();
    if (Number.isFinite(endsAtMs) && endsAtMs < now.getTime()) {
      return false;
    }
  }
  return true;
}

export async function getActiveFeaturedPlacements(): Promise<
  ActiveFeaturedPlacement[]
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("featured_placements")
    .select(
      `
      id, placement_type, title, note, sort_order, starts_at, ends_at, is_active,
      product:product_id (
        id, name, slug, tagline, short_description, full_description,
        website_url, logo_url, pricing_model, platforms, availability_status,
        nigerian_connection_type, nigerian_connection_description,
        verification_status, publication_status, is_featured,
        published_at, updated_at,
        categories:primary_category_id (name, slug),
        product_votes (count)
      )
    `
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(12);

  if (error || !data) {
    return [];
  }

  const now = new Date();
  const active: ActiveFeaturedPlacement[] = [];

  for (const row of data) {
    if (
      !isFeaturedPlacementCurrentlyActive(
        {
          is_active: Boolean(row.is_active),
          starts_at: String(row.starts_at ?? ""),
          ends_at: (row.ends_at as string | null) ?? null,
        },
        now
      )
    ) {
      continue;
    }

    const rawProduct = Array.isArray(row.product)
      ? row.product[0]
      : row.product;
    if (!rawProduct) continue;

    const mapped = mapSupabaseRowToDetail(
      rawProduct as unknown as SupabaseProductRow
    );
    if (mapped.publication_status !== "published") continue;

    active.push({
      id: row.id as string,
      placement_type: row.placement_type as FeaturedPlacementType,
      title: (row.title as string | null) ?? null,
      note: (row.note as string | null) ?? null,
      sort_order: Number(row.sort_order ?? 0),
      starts_at: String(row.starts_at ?? ""),
      ends_at: (row.ends_at as string | null) ?? null,
      product: mapped,
    });
  }

  return active;
}
