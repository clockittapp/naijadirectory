import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/modules/admin/audit";

export type PlacementType =
  | "homepage_featured"
  | "product_of_the_day"
  | "weekly_spotlight";

export interface FeaturedPlacementRow {
  id: string;
  product_id: string;
  placement_type: PlacementType;
  title: string | null;
  note: string | null;
  sort_order: number;
  starts_at: string;
  ends_at: string | null;
  is_active: boolean;
  productName: string;
  productSlug: string;
  productTagline: string;
}

export async function getFeaturedManagementData(): Promise<{
  placements: FeaturedPlacementRow[];
  publishedProducts: { id: string; name: string; slug: string }[];
}> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return { placements: [], publishedProducts: [] };
  }

  const [placementsRes, productsRes] = await Promise.all([
    adminClient
      .from("featured_placements")
      .select(
        `
        id, product_id, placement_type, title, note, sort_order, starts_at, ends_at, is_active,
        product:product_id (name, slug, tagline)
      `
      )
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    adminClient
      .from("products")
      .select("id, name, slug")
      .eq("publication_status", "published")
      .order("name", { ascending: true })
      .limit(300),
  ]);

  const placements: FeaturedPlacementRow[] = (placementsRes.data ?? []).map((row) => {
    const prod = Array.isArray(row.product) ? row.product[0] : row.product;
    return {
      id: row.id as string,
      product_id: row.product_id as string,
      placement_type: row.placement_type as PlacementType,
      title: (row.title as string | null) ?? null,
      note: (row.note as string | null) ?? null,
      sort_order: Number(row.sort_order ?? 0),
      starts_at: row.starts_at as string,
      ends_at: (row.ends_at as string | null) ?? null,
      is_active: Boolean(row.is_active),
      productName: (prod as { name?: string } | null)?.name ?? "Product",
      productSlug: (prod as { slug?: string } | null)?.slug ?? "",
      productTagline: (prod as { tagline?: string } | null)?.tagline ?? "",
    };
  });

  return {
    placements,
    publishedProducts: (productsRes.data ?? []) as {
      id: string;
      name: string;
      slug: string;
    }[],
  };
}

export async function createFeaturedPlacement(params: {
  actorUserId: string;
  productId: string;
  placementType: PlacementType;
  title?: string;
  note?: string;
  sortOrder?: number;
  startsAt?: string;
  endsAt?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();

  const { data, error } = await adminClient
    .from("featured_placements")
    .insert({
      product_id: params.productId,
      placement_type: params.placementType,
      title: params.title?.trim() || null,
      note: params.note?.trim() || null,
      sort_order: params.sortOrder ?? 0,
      starts_at: params.startsAt || new Date().toISOString(),
      ends_at: params.endsAt || null,
      is_active: true,
      created_by: params.actorUserId,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  if (params.placementType === "homepage_featured") {
    await adminClient
      .from("products")
      .update({ is_featured: true })
      .eq("id", params.productId);
  }

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "featured_placement_created",
    targetType: "featured_placement",
    targetId: data.id as string,
    metadata: {
      product_id: params.productId,
      placement_type: params.placementType,
    },
  });

  return { ok: true };
}

export async function removeFeaturedPlacement(params: {
  actorUserId: string;
  placementId: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();

  const { data: existing } = await adminClient
    .from("featured_placements")
    .select("product_id, placement_type")
    .eq("id", params.placementId)
    .maybeSingle();

  const { error } = await adminClient
    .from("featured_placements")
    .delete()
    .eq("id", params.placementId);

  if (error) return { ok: false, error: error.message };

  if (existing && existing.placement_type === "homepage_featured") {
    const { count } = await adminClient
      .from("featured_placements")
      .select("id", { count: "exact", head: true })
      .eq("product_id", existing.product_id)
      .eq("placement_type", "homepage_featured")
      .eq("is_active", true);

    if ((count ?? 0) === 0) {
      await adminClient
        .from("products")
        .update({ is_featured: false })
        .eq("id", existing.product_id);
    }
  }

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "featured_placement_removed",
    targetType: "featured_placement",
    targetId: params.placementId,
  });

  return { ok: true };
}

export async function updateFeaturedPlacementOrder(params: {
  actorUserId: string;
  placementId: string;
  sortOrder: number;
  isActive: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { error } = await adminClient
    .from("featured_placements")
    .update({ sort_order: params.sortOrder, is_active: params.isActive })
    .eq("id", params.placementId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "featured_placement_updated",
    targetType: "featured_placement",
    targetId: params.placementId,
    metadata: { sort_order: params.sortOrder, is_active: params.isActive },
  });

  return { ok: true };
}
