import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/modules/admin/audit";
import type { ReviewModerationStatus } from "@/types/domain";

export interface AdminReviewRow {
  id: string;
  product_id: string;
  profile_id: string;
  rating: number;
  title: string;
  body: string;
  usage_context: string | null;
  status: ReviewModerationStatus;
  is_flagged: boolean;
  moderation_note: string | null;
  created_at: string;
  productName: string;
  productSlug: string;
  reviewerName: string;
  reviewerUsername: string;
}

export async function getAdminReviewsList(query: {
  search?: string;
  status?: ReviewModerationStatus | "flagged" | "all";
  rating?: number | "all";
  page?: number;
  pageSize?: number;
}): Promise<{ items: AdminReviewRow[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(5, query.pageSize ?? 15));

  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return { items: [], total: 0, page, pageSize };
  }

  let q = adminClient
    .from("reviews")
    .select(
      `
      id, product_id, profile_id, rating, title, body, usage_context,
      status, is_flagged, moderation_note, created_at,
      product:product_id (name, slug),
      author:profile_id (display_name, username)
    `
    )
    .order("created_at", { ascending: false })
    .limit(400);

  if (query.status && query.status !== "all") {
    if (query.status === "flagged") {
      q = q.eq("is_flagged", true);
    } else {
      q = q.eq("status", query.status);
    }
  }

  if (query.rating && query.rating !== "all") {
    q = q.eq("rating", query.rating);
  }

  const { data } = await q;

  let rows = (data ?? []).map((r) => {
    const prod = Array.isArray(r.product) ? r.product[0] : r.product;
    const auth = Array.isArray(r.author) ? r.author[0] : r.author;
    return {
      id: r.id as string,
      product_id: r.product_id as string,
      profile_id: r.profile_id as string,
      rating: r.rating as number,
      title: r.title as string,
      body: r.body as string,
      usage_context: (r.usage_context as string | null) ?? null,
      status: r.status as ReviewModerationStatus,
      is_flagged: Boolean(r.is_flagged),
      moderation_note: (r.moderation_note as string | null) ?? null,
      created_at: r.created_at as string,
      productName: (prod as { name?: string } | null)?.name ?? "Product",
      productSlug: (prod as { slug?: string } | null)?.slug ?? "",
      reviewerName:
        (auth as { display_name?: string } | null)?.display_name ?? "User",
      reviewerUsername:
        (auth as { username?: string } | null)?.username ?? "user",
    };
  });

  if (query.search && query.search.trim()) {
    const term = query.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.productName.toLowerCase().includes(term) ||
        r.reviewerName.toLowerCase().includes(term) ||
        r.title.toLowerCase().includes(term) ||
        r.body.toLowerCase().includes(term)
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

export async function moderateReviewAction(params: {
  actorUserId: string;
  reviewId: string;
  decision: "approve" | "reject" | "hide" | "flag" | "unflag" | "delete";
  note?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { data: current } = await adminClient
    .from("reviews")
    .select("status, is_flagged, product_id")
    .eq("id", params.reviewId)
    .maybeSingle();

  if (!current) return { ok: false, error: "Review not found." };

  if (params.decision === "delete") {
    const { error } = await adminClient
      .from("reviews")
      .delete()
      .eq("id", params.reviewId);
    if (error) return { ok: false, error: error.message };

    await recordAuditLog({
      actorProfileId: params.actorUserId,
      action: "review_deleted",
      targetType: "review",
      targetId: params.reviewId,
      previousStatus: current.status as string,
      newStatus: "deleted",
      notes: params.note ?? "Spam review deleted",
    });
    return { ok: true };
  }

  let updatePayload: Record<string, unknown> = {
    moderated_by: params.actorUserId,
    moderated_at: new Date().toISOString(),
    moderation_note: params.note ?? null,
  };
  let nextStatus = current.status as string;

  if (params.decision === "approve") {
    nextStatus = "active";
    updatePayload = { ...updatePayload, status: "active", is_flagged: false };
  } else if (params.decision === "reject") {
    nextStatus = "rejected";
    updatePayload = { ...updatePayload, status: "rejected" };
  } else if (params.decision === "hide") {
    nextStatus = "hidden";
    updatePayload = { ...updatePayload, status: "hidden" };
  } else if (params.decision === "flag") {
    updatePayload = { ...updatePayload, is_flagged: true };
  } else if (params.decision === "unflag") {
    updatePayload = { ...updatePayload, is_flagged: false };
  }

  const { error } = await adminClient
    .from("reviews")
    .update(updatePayload)
    .eq("id", params.reviewId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: `review_${params.decision}`,
    targetType: "review",
    targetId: params.reviewId,
    previousStatus: current.status as string,
    newStatus: nextStatus,
    notes: params.note ?? null,
  });

  return { ok: true };
}
