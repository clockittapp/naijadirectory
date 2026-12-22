import { canModerateSubmission } from "@/lib/permissions/roles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canonicalizeProductUrl, slugify } from "@/lib/utils";
import {
  isModerationDecisionRequiringNotes,
  isValidSubmissionTransition,
} from "@/modules/submissions/lifecycle";
import { DEV_PREVIEW_CATEGORIES } from "@/modules/products/dev-preview";
import type { SubmissionRecord } from "@/modules/submissions/service";
import type { SubmissionStatus, UserRole } from "@/types/domain";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveCategoryUuid(
  adminClient: ReturnType<typeof createSupabaseAdminClient>,
  rawCategoryId: string
): Promise<string> {
  if (UUID_REGEX.test(rawCategoryId)) {
    return rawCategoryId;
  }
  const preview = DEV_PREVIEW_CATEGORIES.find(
    (c) => c.id === rawCategoryId || c.slug === rawCategoryId
  );
  const slug = preview?.slug ?? rawCategoryId.replace(/^cat-/, "");
  const { data: existing } = await adminClient
    .from("categories")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (existing?.id) return existing.id as string;

  if (preview) {
    const { data: created } = await adminClient
      .from("categories")
      .upsert(
        {
          name: preview.name,
          slug: preview.slug,
          description: preview.description,
          icon: preview.icon,
          is_active: true,
          sort_order: preview.sort_order,
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();
    if (created?.id) return created.id as string;
  }

  const { data: firstCat } = await adminClient
    .from("categories")
    .select("id")
    .order("sort_order", { ascending: true })
    .limit(1)
    .maybeSingle();
  return (firstCat?.id as string | undefined) ?? rawCategoryId;
}

export interface ModerationQueueItem extends SubmissionRecord {
  submitter?: {
    username: string;
    display_name: string;
  } | null;
}

export async function getModerationQueue(
  statusFilter?: SubmissionStatus | "all"
): Promise<ModerationQueueItem[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  let query = supabase
    .from("product_submissions")
    .select(
      `
      *,
      submitter:submitted_by (username, display_name)
    `
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error || !data) {
    return [];
  }

  return data as unknown as ModerationQueueItem[];
}

export async function applyModerationDecision(params: {
  actorUserId: string;
  actorRole: UserRole;
  submissionId: string;
  nextStatus: SubmissionStatus;
  reviewNotes?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();

  const { data: submission, error: fetchError } = await adminClient
    .from("product_submissions")
    .select("*")
    .eq("id", params.submissionId)
    .single();

  if (fetchError || !submission) {
    return { ok: false, error: "Submission not found." };
  }

  const record = submission as SubmissionRecord;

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

  // Publish or approve: create/update the product record
  if (params.nextStatus === "published" || params.nextStatus === "approved") {
    const payload = record.submitted_payload as Record<string, unknown>;
    const name = String(payload.name ?? "Untitled Product");
    const websiteUrl = String(payload.websiteUrl ?? "");
    const canonical = canonicalizeProductUrl(websiteUrl);
    const baseSlug = slugify(String(payload.suggestedSlug ?? name)) || "product";
    const uniqueSlug = `${baseSlug}-${record.id.slice(0, 6)}`;

    const publicationStatus =
      params.nextStatus === "published" ? "published" : "approved";

    if (!productId) {
      const resolvedCategoryId = await resolveCategoryUuid(
        adminClient,
        String(payload.primaryCategoryId ?? "")
      );
      const { data: createdProduct, error: productError } = await adminClient
        .from("products")
        .insert({
          name,
          slug: uniqueSlug,
          tagline: String(
            payload.tagline ?? payload.shortDescription ?? "Nigerian digital product"
          ).slice(0, 140),
          short_description: String(payload.shortDescription ?? ""),
          full_description: String(
            payload.fullDescription ?? payload.shortDescription ?? ""
          ),
          website_url: canonical?.normalizedUrl ?? websiteUrl,
          canonical_domain: canonical?.canonicalDomain ?? "",
          logo_url: payload.logoUrl ? String(payload.logoUrl) : null,
          primary_category_id: resolvedCategoryId,
          pricing_model: String(payload.pricingModel ?? "freemium"),
          platforms: Array.isArray(payload.platforms)
            ? payload.platforms
            : ["web"],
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
        .select("id")
        .single();

      if (productError || !createdProduct) {
        return {
          ok: false,
          error: productError?.message ?? "Failed to create product record.",
        };
      }

      productId = createdProduct.id as string;

      // PRD 5.5 & 6 #17: Community submissions must NOT grant ownership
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
      await adminClient
        .from("products")
        .update({
          publication_status: publicationStatus,
          published_at:
            publicationStatus === "published" ? new Date().toISOString() : null,
        })
        .eq("id", productId);
    }
  } else if (
    productId &&
    (params.nextStatus === "suspended" || params.nextStatus === "archived")
  ) {
    await adminClient
      .from("products")
      .update({ publication_status: params.nextStatus })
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

  // Immutable audit log
  await adminClient.from("audit_logs").insert({
    actor_profile_id: params.actorUserId,
    action: `submission_${params.nextStatus}`,
    target_type: "product_submission",
    target_id: record.id,
    metadata: {
      previous_status: record.status,
      next_status: params.nextStatus,
      product_id: productId,
      review_notes: params.reviewNotes ?? null,
    },
  });

  // Notify submitter
  await adminClient.from("notifications").insert({
    profile_id: record.submitted_by,
    type: `submission_${params.nextStatus}`,
    title: `Submission update: ${params.nextStatus.replace("_", " ")}`,
    body:
      params.reviewNotes?.trim() ||
      `Your submission has moved to "${params.nextStatus}".`,
    target_url: "/dashboard/products",
  });

  return { ok: true };
}
