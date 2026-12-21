import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";
import { recordAuditLog } from "@/modules/admin/audit";

export interface AdminCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  parent_id: string | null;
  is_active: boolean;
  sort_order: number;
  productCount: number;
}

export interface AdminTagRow {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export async function getAdminTaxonomyData(): Promise<{
  categories: AdminCategoryRow[];
  tags: AdminTagRow[];
}> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return { categories: [], tags: [] };
  }

  const [catsRes, prodRes, tagsRes, prodTagsRes] = await Promise.all([
    adminClient.from("categories").select("*").order("sort_order", { ascending: true }),
    adminClient.from("products").select("primary_category_id"),
    adminClient.from("tags").select("*").order("name", { ascending: true }),
    adminClient.from("product_tags").select("tag_id"),
  ]);

  const catCounts = new Map<string, number>();
  for (const p of prodRes.data ?? []) {
    const cid = p.primary_category_id as string;
    catCounts.set(cid, (catCounts.get(cid) ?? 0) + 1);
  }

  const tagCounts = new Map<string, number>();
  for (const pt of prodTagsRes.data ?? []) {
    const tid = pt.tag_id as string;
    tagCounts.set(tid, (tagCounts.get(tid) ?? 0) + 1);
  }

  const categories: AdminCategoryRow[] = (catsRes.data ?? []).map((c) => ({
    id: c.id as string,
    name: c.name as string,
    slug: c.slug as string,
    description: (c.description as string | null) ?? null,
    icon: (c.icon as string | null) ?? null,
    parent_id: (c.parent_id as string | null) ?? null,
    is_active: Boolean(c.is_active),
    sort_order: Number(c.sort_order ?? 0),
    productCount: catCounts.get(c.id as string) ?? 0,
  }));

  const tags: AdminTagRow[] = (tagsRes.data ?? []).map((t) => ({
    id: t.id as string,
    name: t.name as string,
    slug: t.slug as string,
    productCount: tagCounts.get(t.id as string) ?? 0,
  }));

  return { categories, tags };
}

export async function upsertAdminCategory(params: {
  actorUserId: string;
  id?: string;
  name: string;
  description?: string;
  icon?: string;
  parentId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const slug = slugify(params.name);
  if (!slug) return { ok: false, error: "Invalid category name." };

  const payload = {
    name: params.name.trim(),
    slug,
    description: params.description?.trim() || null,
    icon: params.icon?.trim() || null,
    parent_id: params.parentId || null,
    sort_order: params.sortOrder ?? 0,
    is_active: params.isActive ?? true,
  };

  if (params.id) {
    const { error } = await adminClient
      .from("categories")
      .update(payload)
      .eq("id", params.id);
    if (error) return { ok: false, error: error.message };

    await recordAuditLog({
      actorProfileId: params.actorUserId,
      action: "category_updated",
      targetType: "category",
      targetId: params.id,
      notes: payload.name,
    });
    return { ok: true };
  }

  const { data, error } = await adminClient
    .from("categories")
    .insert(payload)
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "category_created",
    targetType: "category",
    targetId: data.id as string,
    notes: payload.name,
  });

  return { ok: true };
}

export async function deleteAdminCategory(params: {
  actorUserId: string;
  categoryId: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();

  // Prevent deletion if products are assigned to this category
  const { count } = await adminClient
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("primary_category_id", params.categoryId);

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error: `Cannot delete category: ${count} product(s) are still assigned to it. Reassign them first.`,
    };
  }

  const { error } = await adminClient
    .from("categories")
    .delete()
    .eq("id", params.categoryId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "category_deleted",
    targetType: "category",
    targetId: params.categoryId,
  });

  return { ok: true };
}

export async function createAdminTag(params: {
  actorUserId: string;
  name: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const slug = slugify(params.name);
  if (!slug) return { ok: false, error: "Invalid tag name." };

  const { data, error } = await adminClient
    .from("tags")
    .insert({ name: params.name.trim(), slug })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "tag_created",
    targetType: "tag",
    targetId: data.id as string,
    notes: params.name.trim(),
  });

  return { ok: true };
}

export async function deleteAdminTag(params: {
  actorUserId: string;
  tagId: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { error } = await adminClient.from("tags").delete().eq("id", params.tagId);
  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "tag_deleted",
    targetType: "tag",
    targetId: params.tagId,
  });

  return { ok: true };
}
