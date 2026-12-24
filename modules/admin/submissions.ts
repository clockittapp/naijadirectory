import { canModerateSubmission } from "@/lib/permissions/roles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { canonicalizeProductUrl, slugify } from "@/lib/utils";
import {
  isModerationDecisionRequiringNotes,
  isValidSubmissionTransition,
} from "@/modules/submissions/lifecycle";
import { dispatchAdminNotification, recordAuditLog } from "@/modules/admin/audit";
import { DEV_PREVIEW_CATEGORIES } from "@/modules/products/dev-preview";
import type { SubmissionStatus, UserRole } from "@/types/domain";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

async function resolvePrimaryCategoryUuid(
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  rawCategoryId: string
): Promise<string | null> {
  if (isUuid(rawCategoryId)) {
    return rawCategoryId;
  }

  const previewMatch = DEV_PREVIEW_CATEGORIES.find(
    (c) => c.id === rawCategoryId || c.slug === rawCategoryId
  );
  const slug = previewMatch?.slug ?? rawCategoryId.replace(/^cat-/, "");

  const { data: existing } = await adminClient
    .from("categories")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (existing?.id) {
    return existing.id as string;
  }

  if (previewMatch) {
    const { data: created } = await adminClient
      .from("categories")
      .upsert(
        {
          name: previewMatch.name,
          slug: previewMatch.slug,
          description: previewMatch.description,
          icon: previewMatch.icon,
          is_active: true,
          sort_order: previewMatch.sort_order,
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();

    if (created?.id) {
      return created.id as string;
    }
  }

  const { data: firstCat } = await adminClient
    .from("categories")
    .select("id")
    .order("sort_order", { ascending: true })
    .limit(1)
    .maybeSingle();

  return (firstCat?.id as string | undefined) ?? null;
}

export interface AdminSubmissionRow {
  id: string;
  product_id: string | null;
  submitted_by: string;
  submission_type: "founder" | "community";
  status: SubmissionStatus;
  submitted_payload: Record<string, unknown>;
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  submitter?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
    role: string;
  } | null;
  categoryName?: string;
}

export interface SubmissionListQuery {
  status?: SubmissionStatus | "all";
  source?: "founder" | "community" | "all";
  search?: string;
  sort?: "newest" | "oldest";
  page?: number;
  pageSize?: number;
}

export async function getAdminSubmissionsList(query: SubmissionListQuery): Promise<{
  items: AdminSubmissionRow[];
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

  const [{ data: categories }, subRes] = await Promise.all([
    adminClient.from("categories").select("id, name"),
    (() => {
      let q = adminClient
        .from("product_submissions")
        .select(
          `
          *,
          submitter:submitted_by (id, username, display_name, avatar_url, role)
        `,
          { count: "exact" }
        )
        .order("created_at", { ascending: query.sort === "oldest" });

      if (query.status && query.status !== "all") {
        q = q.eq("status", query.status);
      }
      if (query.source && query.source !== "all") {
        q = q.eq("submission_type", query.source);
      }
      return q.limit(300);
    })(),
  ]);

  const catMap = new Map<string, string>();
  for (const c of DEV_PREVIEW_CATEGORIES) {
    catMap.set(c.id, c.name);
  }
  for (const c of categories ?? []) {
    catMap.set(c.id as string, c.name as string);
  }

  let rows = (subRes.data ?? []) as unknown as AdminSubmissionRow[];

  if (query.search && query.search.trim()) {
    const term = query.search.trim().toLowerCase();
    rows = rows.filter((item) => {
      const payload = item.submitted_payload ?? {};
      const name = String(payload.name ?? "").toLowerCase();
      const url = String(payload.websiteUrl ?? "").toLowerCase();
      const submitter =
        `${item.submitter?.display_name ?? ""} ${item.submitter?.username ?? ""}`.toLowerCase();
      return (
        name.includes(term) || url.includes(term) || submitter.includes(term)
      );
    });
  }

  const total = rows.length;
  const start = (page - 1) * pageSize;
  const paged = rows.slice(start, start + pageSize).map((row) => {
    const catId = String(row.submitted_payload?.primaryCategoryId ?? "");
    return {
      ...row,
      categoryName: catMap.get(catId) ?? "Uncategorized",
    };
  });

  return { items: paged, total, page, pageSize };
}

export async function getAdminSubmissionDetail(id: string): Promise<{
  submission: AdminSubmissionRow | null;
  categoryName: string | null;
  productSlug: string | null;
  duplicateMatches: { id: string; name: string; slug: string; publication_status: string }[];
  auditHistory: {
    id: string;
    action: string;
    created_at: string;
    metadata: Record<string, unknown>;
    actorName: string;
  }[];
}> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return {
      submission: null,
      categoryName: null,
      productSlug: null,
      duplicateMatches: [],
      auditHistory: [],
    };
  }

  const { data: submission } = await adminClient
    .from("product_submissions")
    .select(
      `
      *,
      submitter:submitted_by (id, username, display_name, avatar_url, role)
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (!submission) {
    return {
      submission: null,
      categoryName: null,
      productSlug: null,
      duplicateMatches: [],
      auditHistory: [],
    };
  }

  const typed = submission as unknown as AdminSubmissionRow;
  const payload = typed.submitted_payload ?? {};
  const catId = String(payload.primaryCategoryId ?? "");
  const canonicalDomain = String(payload.canonicalDomain ?? "");

  const [catRes, prodRes, dupRes, auditRes] = await Promise.all([
    catId && isUuid(catId)
      ? adminClient
          .from("categories")
          .select("name")
          .eq("id", catId)
          .maybeSingle()
      : Promise.resolve({
          data: catId
            ? {
                name:
                  DEV_PREVIEW_CATEGORIES.find((c) => c.id === catId)?.name ??
                  null,
              }
            : null,
        }),
    typed.product_id
      ? adminClient
          .from("products")
          .select("slug")
          .eq("id", typed.product_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    canonicalDomain
      ? adminClient
          .from("products")
          .select("id, name, slug, publication_status")
          .eq("canonical_domain", canonicalDomain)
          .limit(5)
      : Promise.resolve({ data: [] }),
    adminClient
      .from("audit_logs")
      .select("id, action, created_at, metadata, actor:actor_profile_id(display_name, username)")
      .eq("target_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const auditHistory = (auditRes.data ?? []).map((a) => {
    const actor = Array.isArray(a.actor) ? a.actor[0] : a.actor;
    return {
      id: a.id as string,
      action: a.action as string,
      created_at: a.created_at as string,
      metadata: (a.metadata as Record<string, unknown>) ?? {},
      actorName:
        (actor as { display_name?: string; username?: string } | null)
          ?.display_name ?? "System",
    };
  });

  return {
    submission: typed,
    categoryName: (catRes.data?.name as string | undefined) ?? null,
    productSlug: (prodRes.data?.slug as string | undefined) ?? null,
    duplicateMatches: ((dupRes.data ?? []) as {
      id: string;
      name: string;
      slug: string;
      publication_status: string;
    }[]).filter((d) => d.id !== typed.product_id),
    auditHistory,
  };
}

export async function executeSubmissionModeration(params: {
  actorUserId: string;
  actorRole: UserRole;
  submissionId: string;
  nextStatus: SubmissionStatus;
  reviewNotes?: string;
}): Promise<{ ok: boolean; error?: string; productId?: string | null }> {
  const adminClient = createSupabaseAdminClient();

  const { data: submission, error: fetchError } = await adminClient
    .from("product_submissions")
    .select("*")
    .eq("id", params.submissionId)
    .single();

  if (fetchError || !submission) {
    return { ok: false, error: "Submission not found." };
  }

  const record = submission as unknown as AdminSubmissionRow;

  if (
    !canModerateSubmission({
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      submitterUserId: record.submitted_by,
    })
  ) {
    return {
      ok: false,
      error: "You cannot moderate or approve your own submission.",
    };
  }

  if (!isValidSubmissionTransition(record.status, params.nextStatus)) {
    return {
      ok: false,
      error: `Invalid status transition from '${record.status}' to '${params.nextStatus}'.`,
    };
  }

  if (
    isModerationDecisionRequiringNotes(params.nextStatus) &&
    (!params.reviewNotes || params.reviewNotes.trim().length < 5)
  ) {
    return {
      ok: false,
      error: "Please provide a clear reason/note for this decision.",
    };
  }

  let productId = record.product_id;
  const payload = record.submitted_payload ?? {};
  const productName = String(payload.name ?? "Untitled Product");
  const tagline = String(
    payload.tagline ?? payload.shortDescription ?? "Nigerian digital product"
  ).slice(0, 140);
  const shortDesc = String(payload.shortDescription ?? "");
  let productSlug: string | null = null;

  if (params.nextStatus === "published" || params.nextStatus === "approved") {
    const websiteUrl = String(payload.websiteUrl ?? "");
    const canonical = canonicalizeProductUrl(websiteUrl);
    const baseSlug = slugify(String(payload.suggestedSlug ?? productName)) || "product";
    const uniqueSlug = `${baseSlug}-${record.id.slice(0, 6)}`;
    const publicationStatus =
      params.nextStatus === "published" ? "published" : "approved";

    const seoTitle = `${productName} — ${tagline}`.slice(0, 120);
    const seoDescription = shortDesc.slice(0, 160);

    if (!productId) {
      const resolvedCategoryId = await resolvePrimaryCategoryUuid(
        adminClient,
        String(payload.primaryCategoryId ?? "")
      );

      if (!resolvedCategoryId) {
        return {
          ok: false,
          error:
            "No valid category found. Please create or seed categories first.",
        };
      }

      const { data: createdProduct, error: productError } = await adminClient
        .from("products")
        .insert({
          name: productName,
          slug: uniqueSlug,
          tagline,
          short_description: shortDesc,
          full_description: String(payload.fullDescription ?? shortDesc),
          problem_solved: payload.problemSolved ? String(payload.problemSolved) : null,
          target_audience: payload.targetAudience ? String(payload.targetAudience) : null,
          key_features: Array.isArray(payload.keyFeatures)
            ? payload.keyFeatures.map(String)
            : [],
          demo_video_url: payload.demoVideoUrl ? String(payload.demoVideoUrl) : null,
          seo_title: seoTitle,
          seo_description: seoDescription,
          website_url: canonical?.normalizedUrl ?? websiteUrl,
          canonical_domain: canonical?.canonicalDomain ?? "",
          logo_url: payload.logoUrl ? String(payload.logoUrl) : null,
          primary_category_id: resolvedCategoryId,
          pricing_model: String(payload.pricingModel ?? "freemium"),
          platforms: Array.isArray(payload.platforms) ? payload.platforms : ["web"],
          availability_status: String(payload.availabilityStatus ?? "live"),
          nigerian_connection_type: String(
            payload.nigerianConnectionType ?? "nigerian_built"
          ),
          nigerian_connection_description: String(
            payload.nigerianConnectionDescription ?? ""
          ),
          verification_status:
            record.submission_type === "founder" ? "pending" : "unverified",
          publication_status: publicationStatus,
          submitted_by: record.submitted_by,
          published_at:
            publicationStatus === "published" ? new Date().toISOString() : null,
        })
        .select("id, slug")
        .single();

      if (productError || !createdProduct) {
        return {
          ok: false,
          error: productError?.message ?? "Failed to create product record.",
        };
      }

      productId = createdProduct.id as string;
      productSlug = createdProduct.slug as string;

      if (record.submission_type === "founder") {
        await adminClient.from("product_owners").upsert(
          {
            product_id: productId,
            profile_id: record.submitted_by,
            ownership_role: "owner",
            verification_status: "verified",
          },
          { onConflict: "product_id,profile_id" }
        );
      }
    } else {
      const { data: updatedProd } = await adminClient
        .from("products")
        .update({
          publication_status: publicationStatus,
          seo_title: seoTitle,
          seo_description: seoDescription,
          published_at:
            publicationStatus === "published" ? new Date().toISOString() : null,
        })
        .eq("id", productId)
        .select("slug")
        .single();
      productSlug = (updatedProd?.slug as string | undefined) ?? null;
    }
  } else if (
    productId &&
    (params.nextStatus === "suspended" || params.nextStatus === "archived")
  ) {
    await adminClient
      .from("products")
      .update({
        publication_status: params.nextStatus,
        suspension_reason:
          params.nextStatus === "suspended"
            ? params.reviewNotes?.trim() ?? null
            : null,
      })
      .eq("id", productId);
  }

  const { error: updateSubError } = await adminClient
    .from("product_submissions")
    .update({
      product_id: productId,
      status: params.nextStatus,
      review_notes: params.reviewNotes?.trim() || null,
      reviewed_by: params.actorUserId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", record.id);

  if (updateSubError) {
    return { ok: false, error: updateSubError.message };
  }

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: `submission_${params.nextStatus}`,
    targetType: "product_submission",
    targetId: record.id,
    previousStatus: record.status,
    newStatus: params.nextStatus,
    notes: params.reviewNotes ?? null,
    metadata: { product_id: productId },
  });

  const templateMap: Partial<Record<SubmissionStatus, string>> = {
    approved: "submission_approved",
    published: "product_published",
    changes_requested: "changes_requested",
    rejected: "submission_rejected",
    suspended: "product_suspended",
  };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://NaijaLaunches.ng";
  await dispatchAdminNotification({
    recipientProfileId: record.submitted_by,
    type: `submission_${params.nextStatus}`,
    title: `${productName}: ${params.nextStatus.replace(/_/g, " ")}`,
    body:
      params.reviewNotes?.trim() ||
      `Your submission for ${productName} has moved to "${params.nextStatus.replace(/_/g, " ")}".`,
    targetUrl: productSlug ? `/products/${productSlug}` : "/dashboard/products",
    templateKey: templateMap[params.nextStatus],
    templateVars: {
      product_name: productName,
      review_notes: params.reviewNotes?.trim() ?? "",
      product_url: productSlug ? `${appUrl}/products/${productSlug}` : `${appUrl}/dashboard/products`,
    },
  });

  return { ok: true, productId };
}

export async function flagSubmissionForReview(params: {
  actorUserId: string;
  submissionId: string;
  flagReason: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { data: submission } = await adminClient
    .from("product_submissions")
    .select("submitted_payload, status")
    .eq("id", params.submissionId)
    .single();

  if (!submission) return { ok: false, error: "Submission not found." };

  const updatedPayload = {
    ...((submission.submitted_payload as Record<string, unknown>) ?? {}),
    flaggedForReview: true,
    flagReason: params.flagReason,
  };

  const { error } = await adminClient
    .from("product_submissions")
    .update({
      submitted_payload: updatedPayload,
      status: submission.status === "pending" ? "under_review" : submission.status,
    })
    .eq("id", params.submissionId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "submission_flagged",
    targetType: "product_submission",
    targetId: params.submissionId,
    notes: params.flagReason,
  });

  return { ok: true };
}
