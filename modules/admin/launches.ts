import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/modules/admin/audit";
import type { LaunchStatus } from "@/types/domain";

export interface AdminLaunchRow {
  id: string;
  product_id: string;
  slug: string;
  title: string;
  description: string;
  launch_date: string | null;
  status: LaunchStatus;
  is_featured: boolean;
  banner_image_url: string | null;
  admin_notes: string | null;
  published_at: string | null;
  created_at: string;
  productName: string;
  productSlug: string;
  submitterName: string;
  voteCount: number;
}

export async function getAdminLaunchesList(
  statusFilter?: LaunchStatus | "all"
): Promise<AdminLaunchRow[]> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return [];
  }

  let q = adminClient
    .from("launches")
    .select(
      `
      *,
      product:product_id (name, slug),
      submitter:submitted_by (display_name, username),
      launch_votes (count)
    `
    )
    .order("launch_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(200);

  if (statusFilter && statusFilter !== "all") {
    q = q.eq("status", statusFilter);
  }

  const { data } = await q;
  return (data ?? []).map((row) => {
    const prod = Array.isArray(row.product) ? row.product[0] : row.product;
    const sub = Array.isArray(row.submitter) ? row.submitter[0] : row.submitter;
    const votes = row.launch_votes as { count: number }[] | null;
    return {
      id: row.id as string,
      product_id: row.product_id as string,
      slug: row.slug as string,
      title: row.title as string,
      description: row.description as string,
      launch_date: (row.launch_date as string | null) ?? null,
      status: row.status as LaunchStatus,
      is_featured: Boolean(row.is_featured),
      banner_image_url: (row.banner_image_url as string | null) ?? null,
      admin_notes: (row.admin_notes as string | null) ?? null,
      published_at: (row.published_at as string | null) ?? null,
      created_at: row.created_at as string,
      productName: (prod as { name?: string } | null)?.name ?? "Product",
      productSlug: (prod as { slug?: string } | null)?.slug ?? "",
      submitterName:
        (sub as { display_name?: string } | null)?.display_name ?? "Founder",
      voteCount: votes?.[0]?.count ?? 0,
    };
  });
}

export async function updateAdminLaunch(params: {
  actorUserId: string;
  launchId: string;
  status?: LaunchStatus;
  title?: string;
  description?: string;
  launchDate?: string | null;
  isFeatured?: boolean;
  bannerImageUrl?: string | null;
  adminNotes?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { data: current } = await adminClient
    .from("launches")
    .select("status")
    .eq("id", params.launchId)
    .maybeSingle();

  if (!current) return { ok: false, error: "Launch not found." };

  const updatePayload: Record<string, unknown> = {};
  if (params.status !== undefined) {
    updatePayload.status = params.status;
    if (params.status === "published") {
      updatePayload.published_at = new Date().toISOString();
    }
  }
  if (params.title !== undefined) updatePayload.title = params.title.trim();
  if (params.description !== undefined)
    updatePayload.description = params.description.trim();
  if (params.launchDate !== undefined)
    updatePayload.launch_date = params.launchDate || null;
  if (params.isFeatured !== undefined)
    updatePayload.is_featured = params.isFeatured;
  if (params.bannerImageUrl !== undefined)
    updatePayload.banner_image_url = params.bannerImageUrl || null;
  if (params.adminNotes !== undefined)
    updatePayload.admin_notes = params.adminNotes || null;

  const { error } = await adminClient
    .from("launches")
    .update(updatePayload)
    .eq("id", params.launchId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "launch_updated",
    targetType: "launch",
    targetId: params.launchId,
    previousStatus: current.status as string,
    newStatus: params.status ?? (current.status as string),
    notes: params.adminNotes ?? null,
  });

  return { ok: true };
}
