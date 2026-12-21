import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { canonicalizeProductUrl } from "@/lib/utils";
import { recordAuditLog } from "@/modules/admin/audit";
import type {
  AvailabilityStatus,
  NigerianConnectionType,
  PricingModel,
  PublicationStatus,
  VerificationStatus,
} from "@/types/domain";

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  website_url: string;
  logo_url: string | null;
  primary_category_id: string;
  categoryName: string;
  pricing_model: PricingModel;
  availability_status: AvailabilityStatus;
  publication_status: PublicationStatus;
  verification_status: VerificationStatus;
  is_featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminProductListQuery {
  search?: string;
  categoryId?: string;
  status?: PublicationStatus | "all";
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export async function getAdminProductsList(query: AdminProductListQuery): Promise<{
  items: AdminProductRow[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(5, query.pageSize ?? 15));

  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return { items: [], total: 0, page, pageSize };
  }

  let q = adminClient
    .from("products")
    .select(
      `
      id, name, slug, tagline, website_url, logo_url, primary_category_id,
      pricing_model, availability_status, publication_status, verification_status,
      is_featured, published_at, created_at, updated_at,
      categories:primary_category_id (name)
    `
    )
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(400);

  if (query.status && query.status !== "all") {
    q = q.eq("publication_status", query.status);
  }
  if (query.categoryId && query.categoryId !== "all") {
    q = q.eq("primary_category_id", query.categoryId);
  }
  if (query.dateFrom) {
    q = q.gte("published_at", `${query.dateFrom}T00:00:00Z`);
  }
  if (query.dateTo) {
    q = q.lte("published_at", `${query.dateTo}T23:59:59Z`);
  }

  const { data } = await q;

  let rows = (data ?? []).map((row) => {
    const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories;
    return {
      ...row,
      categoryName: (cat as { name?: string } | null)?.name ?? "Uncategorized",
    } as unknown as AdminProductRow;
  });

  if (query.search && query.search.trim()) {
    const term = query.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.name.toLowerCase().includes(term) ||
        r.tagline.toLowerCase().includes(term) ||
        r.website_url.toLowerCase().includes(term)
    );
  }

  const total = rows.length;
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    total,
    page,
    pageSize,
  };
}

export async function getAdminProductDetail(id: string) {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return null;
  }

  const [prodRes, tagsRes, allTagsRes, catsRes, secCatsRes, imagesRes] =
    await Promise.all([
      adminClient.from("products").select("*").eq("id", id).maybeSingle(),
      adminClient.from("product_tags").select("tag_id").eq("product_id", id),
      adminClient.from("tags").select("id, name, slug").order("name"),
      adminClient
        .from("categories")
        .select("id, name, slug")
        .order("sort_order"),
      adminClient
        .from("product_categories")
        .select("category_id")
        .eq("product_id", id),
      adminClient
        .from("product_images")
        .select("id, storage_path, alt_text, sort_order")
        .eq("product_id", id)
        .order("sort_order"),
    ]);

  if (!prodRes.data) return null;

  return {
    product: prodRes.data as Record<string, unknown>,
    selectedTagIds: (tagsRes.data ?? []).map((t) => t.tag_id as string),
    selectedSecondaryCategoryIds: (secCatsRes.data ?? []).map(
      (c) => c.category_id as string
    ),
    allTags: (allTagsRes.data ?? []) as { id: string; name: string; slug: string }[],
    allCategories: (catsRes.data ?? []) as {
      id: string;
      name: string;
      slug: string;
    }[],
    images: (imagesRes.data ?? []) as {
      id: string;
      storage_path: string;
      alt_text: string | null;
      sort_order: number;
    }[],
  };
}

export async function updateAdminProduct(params: {
  actorUserId: string;
  productId: string;
  name: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  websiteUrl: string;
  logoUrl?: string | null;
  primaryCategoryId: string;
  secondaryCategoryIds?: string[];
  tagIds?: string[];
  pricingModel: PricingModel;
  availabilityStatus: AvailabilityStatus;
  nigerianConnectionType: NigerianConnectionType;
  nigerianConnectionDescription: string;
  platforms: string[];
  seoTitle?: string;
  seoDescription?: string;
  isFeatured?: boolean;
  verificationStatus?: VerificationStatus;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const canonical = canonicalizeProductUrl(params.websiteUrl);
  if (!canonical) {
    return { ok: false, error: "Enter a valid website URL." };
  }

  const { error } = await adminClient
    .from("products")
    .update({
      name: params.name,
      tagline: params.tagline,
      short_description: params.shortDescription,
      full_description: params.fullDescription,
      website_url: canonical.normalizedUrl,
      canonical_domain: canonical.canonicalDomain,
      logo_url: params.logoUrl || null,
      primary_category_id: params.primaryCategoryId,
      pricing_model: params.pricingModel,
      availability_status: params.availabilityStatus,
      nigerian_connection_type: params.nigerianConnectionType,
      nigerian_connection_description: params.nigerianConnectionDescription,
      platforms: params.platforms.length > 0 ? params.platforms : ["web"],
      seo_title: params.seoTitle || null,
      seo_description: params.seoDescription || null,
      is_featured: Boolean(params.isFeatured),
      ...(params.verificationStatus
        ? { verification_status: params.verificationStatus }
        : {}),
    })
    .eq("id", params.productId);

  if (error) return { ok: false, error: error.message };

  if (params.tagIds) {
    await adminClient
      .from("product_tags")
      .delete()
      .eq("product_id", params.productId);
    if (params.tagIds.length > 0) {
      await adminClient.from("product_tags").insert(
        params.tagIds.map((tagId) => ({
          product_id: params.productId,
          tag_id: tagId,
        }))
      );
    }
  }

  if (params.secondaryCategoryIds) {
    await adminClient
      .from("product_categories")
      .delete()
      .eq("product_id", params.productId);
    const filtered = params.secondaryCategoryIds.filter(
      (cid) => cid !== params.primaryCategoryId
    );
    if (filtered.length > 0) {
      await adminClient.from("product_categories").insert(
        filtered.map((categoryId) => ({
          product_id: params.productId,
          category_id: categoryId,
        }))
      );
    }
  }

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "product_edited",
    targetType: "product",
    targetId: params.productId,
    notes: `Updated listing for ${params.name}`,
  });

  return { ok: true };
}

export async function changeProductPublicationStatus(params: {
  actorUserId: string;
  productId: string;
  nextStatus: PublicationStatus;
  reason?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { data: current } = await adminClient
    .from("products")
    .select("publication_status, name")
    .eq("id", params.productId)
    .maybeSingle();

  if (!current) return { ok: false, error: "Product not found." };

  const { error } = await adminClient
    .from("products")
    .update({
      publication_status: params.nextStatus,
      suspension_reason:
        params.nextStatus === "suspended" ? params.reason ?? null : null,
      published_at:
        params.nextStatus === "published" ? new Date().toISOString() : undefined,
    })
    .eq("id", params.productId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: `product_${params.nextStatus}`,
    targetType: "product",
    targetId: params.productId,
    previousStatus: current.publication_status as string,
    newStatus: params.nextStatus,
    notes: params.reason ?? null,
  });

  return { ok: true };
}

export async function bulkUpdateProducts(params: {
  actorUserId: string;
  productIds: string[];
  operation: "unpublish" | "suspend" | "archive" | "feature" | "unfeature";
  reason?: string;
}): Promise<{ ok: boolean; count: number; error?: string }> {
  if (params.productIds.length === 0) {
    return { ok: false, count: 0, error: "No products selected." };
  }

  const adminClient = createSupabaseAdminClient();
  let updatePayload: Record<string, unknown> = {};

  switch (params.operation) {
    case "unpublish":
      updatePayload = { publication_status: "approved" };
      break;
    case "suspend":
      updatePayload = {
        publication_status: "suspended",
        suspension_reason: params.reason ?? "Bulk suspended by administrator",
      };
      break;
    case "archive":
      updatePayload = { publication_status: "archived" };
      break;
    case "feature":
      updatePayload = { is_featured: true };
      break;
    case "unfeature":
      updatePayload = { is_featured: false };
      break;
  }

  const { error } = await adminClient
    .from("products")
    .update(updatePayload)
    .in("id", params.productIds);

  if (error) return { ok: false, count: 0, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: `product_bulk_${params.operation}`,
    targetType: "product",
    notes: `${params.productIds.length} products updated`,
    metadata: { product_ids: params.productIds, reason: params.reason ?? null },
  });

  return { ok: true, count: params.productIds.length };
}

export async function permanentlyDeleteProduct(params: {
  actorUserId: string;
  productId: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { data: prod } = await adminClient
    .from("products")
    .select("name, slug")
    .eq("id", params.productId)
    .maybeSingle();

  if (!prod) return { ok: false, error: "Product not found." };

  const { error } = await adminClient
    .from("products")
    .delete()
    .eq("id", params.productId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "product_deleted",
    targetType: "product",
    targetId: params.productId,
    notes: `Permanently deleted product ${prod.name} (${prod.slug})`,
  });

  return { ok: true };
}
