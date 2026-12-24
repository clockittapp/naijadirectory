import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isConfirmationExpired,
  readConfirmationMetadata,
} from "@/lib/mcp/confirmation";
import { canonicalizeProductUrl, slugify } from "@/lib/utils";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SubmissionStatus } from "@/types/domain";
import type {
  CommunitySuggestionInput,
  FounderSubmissionInput,
  OwnershipClaimInput,
} from "@/lib/validation/submissions";

export interface SubmissionRecord {
  id: string;
  product_id: string | null;
  submitted_by: string;
  submission_type: "founder" | "community";
  status: SubmissionStatus;
  submitted_payload: Record<string, unknown>;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubmissionResult {
  ok: boolean;
  submissionId?: string;
  duplicateWarning?: string;
  error?: string;
}

export interface PendingDuplicateMatch {
  exists: boolean;
  submissionId?: string;
  status?: SubmissionStatus;
}

const ACTIVE_PENDING_STATUSES: SubmissionStatus[] = [
  "draft",
  "pending",
  "under_review",
  "changes_requested",
];

export async function checkDuplicateCanonicalDomain(
  canonicalDomain: string,
  client?: SupabaseClient
): Promise<{ exists: boolean; existingName?: string; existingSlug?: string }> {
  const supabase = client ?? (await createSupabaseServerClient());
  if (!supabase) {
    return { exists: false };
  }

  const { data } = await supabase
    .from("products")
    .select("name, slug")
    .eq("canonical_domain", canonicalDomain)
    .limit(1)
    .maybeSingle();

  if (!data) {
    return { exists: false };
  }

  return {
    exists: true,
    existingName: data.name as string,
    existingSlug: data.slug as string,
  };
}

const ACTIVE_BLOCKING_NON_DRAFT_STATUSES: SubmissionStatus[] = [
  "pending",
  "under_review",
  "changes_requested",
];

/**
 * Checks whether the given user already has an active/pending submission
 * matching the canonical domain. Scoped strictly to submitted_by = userId.
 *
 * Queries in two stages so expired drafts can NEVER hide an older active
 * non-draft submission behind a result limit:
 * 1. Check non-draft active statuses (`pending`, `under_review`, `changes_requested`).
 * 2. Check all `draft` rows for the founder + domain (no arbitrary limit),
 *    ignoring expired MCP drafts while preserving non-MCP draft blocking.
 *
 * - rejected/published/archived/suspended submissions do not block resubmission.
 *
 * KNOWN LIMITATION: These SELECT checks are not atomic with INSERT. Concurrent
 * requests can still race until a partial unique index migration is approved.
 */
export async function checkOwnPendingDuplicate(
  userId: string,
  canonicalDomain: string,
  client?: SupabaseClient,
  nowMs = Date.now()
): Promise<PendingDuplicateMatch> {
  const supabase = client ?? (await createSupabaseServerClient());
  if (!supabase) {
    return { exists: false };
  }

  // Stage 1: Priority check for active non-draft submissions.
  const { data: nonDraftData } = await supabase
    .from("product_submissions")
    .select("id, status, submitted_payload")
    .eq("submitted_by", userId)
    .in("status", ACTIVE_BLOCKING_NON_DRAFT_STATUSES)
    .eq("submitted_payload->>canonicalDomain", canonicalDomain)
    .order("created_at", { ascending: false })
    .limit(1);

  if (nonDraftData) {
    const nonDraftRows = Array.isArray(nonDraftData)
      ? nonDraftData
      : [nonDraftData];
    const match = (nonDraftRows as { id?: string; status?: SubmissionStatus }[]).find(
      (row) => row?.id && row?.status && row.status !== "draft"
    );
    if (match?.id && match.status) {
      return {
        exists: true,
        submissionId: match.id,
        status: match.status,
      };
    }
  }

  // Stage 2: Check all draft rows for this founder + domain without a fixed limit.
  const { data: draftData } = await supabase
    .from("product_submissions")
    .select("id, status, submitted_payload")
    .eq("submitted_by", userId)
    .eq("status", "draft")
    .eq("submitted_payload->>canonicalDomain", canonicalDomain)
    .order("created_at", { ascending: false });

  if (!draftData) {
    return { exists: false };
  }

  const draftRows = Array.isArray(draftData) ? draftData : [draftData];
  for (const row of draftRows as {
    id: string;
    status: SubmissionStatus;
    submitted_payload?: Record<string, unknown> | null;
  }[]) {
    if (row.status === "draft") {
      const confirmation = readConfirmationMetadata(row.submitted_payload);
      if (confirmation && isConfirmationExpired(confirmation, nowMs)) {
        continue;
      }
    }

    return {
      exists: true,
      submissionId: row.id,
      status: row.status,
    };
  }

  return { exists: false };
}

async function isUserSuspended(
  supabase: SupabaseClient,
  userId: string
): Promise<boolean> {
  const { data } = await supabase
    .from("profiles")
    .select("account_status")
    .eq("id", userId)
    .maybeSingle();
  return data?.account_status === "suspended";
}

export async function createFounderSubmission(
  userId: string,
  input: FounderSubmissionInput,
  client?: SupabaseClient
): Promise<SubmissionResult> {
  const supabase = client ?? (await createSupabaseServerClient());
  if (!supabase) {
    return {
      ok: false,
      error:
        "Supabase is not configured. Add your Supabase environment variables to submit products.",
    };
  }

  if (await isUserSuspended(supabase, userId)) {
    return {
      ok: false,
      error: "Your account is currently suspended and cannot submit products.",
    };
  }

  const canonical = canonicalizeProductUrl(input.websiteUrl);
  if (!canonical) {
    return { ok: false, error: "Invalid product website URL." };
  }

  const duplicate = await checkDuplicateCanonicalDomain(
    canonical.canonicalDomain,
    supabase
  );

  const payload = {
    ...input,
    websiteUrl: canonical.normalizedUrl,
    canonicalDomain: canonical.canonicalDomain,
    suggestedSlug: slugify(input.name),
    duplicateDetected: duplicate.exists,
    duplicateProductSlug: duplicate.existingSlug ?? null,
  };

  const { data, error } = await supabase
    .from("product_submissions")
    .insert({
      submitted_by: userId,
      submission_type: "founder",
      status: "pending",
      submitted_payload: payload,
    })
    .select("id")
    .single();

  if (error || !data) {
    if (error?.code === "23505") {
      return {
        ok: false,
        error: "You already have an active submission for this product domain.",
      };
    }
    return {
      ok: false,
      error: error?.message ?? "Failed to create product submission.",
    };
  }

  return {
    ok: true,
    submissionId: data.id as string,
    duplicateWarning: duplicate.exists
      ? `A listing with domain ${canonical.canonicalDomain} (${duplicate.existingName}) already exists. Your submission has been flagged for moderator review.`
      : undefined,
  };
}

export async function createCommunitySuggestion(
  userId: string,
  input: CommunitySuggestionInput
): Promise<SubmissionResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      error:
        "Supabase is not configured. Add your Supabase environment variables to suggest products.",
    };
  }

  if (await isUserSuspended(supabase, userId)) {
    return {
      ok: false,
      error: "Your account is currently suspended and cannot submit suggestions.",
    };
  }

  const canonical = canonicalizeProductUrl(input.websiteUrl);
  if (!canonical) {
    return { ok: false, error: "Invalid product website URL." };
  }

  const duplicate = await checkDuplicateCanonicalDomain(
    canonical.canonicalDomain
  );

  const payload = {
    ...input,
    websiteUrl: canonical.normalizedUrl,
    canonicalDomain: canonical.canonicalDomain,
    suggestedSlug: slugify(input.name),
    duplicateDetected: duplicate.exists,
    duplicateProductSlug: duplicate.existingSlug ?? null,
  };

  const { data, error } = await supabase
    .from("product_submissions")
    .insert({
      submitted_by: userId,
      submission_type: "community",
      status: "pending",
      submitted_payload: payload,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Failed to submit community suggestion.",
    };
  }

  return {
    ok: true,
    submissionId: data.id as string,
    duplicateWarning: duplicate.exists
      ? `Note: ${canonical.canonicalDomain} already exists in the directory; moderators will review this suggestion.`
      : undefined,
  };
}

export async function getUserSubmissions(
  userId: string,
  client?: SupabaseClient
): Promise<SubmissionRecord[]> {
  const supabase = client ?? (await createSupabaseServerClient());
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("product_submissions")
    .select("*")
    .eq("submitted_by", userId)
    .order("created_at", { ascending: false });

  if (error || !data) {
    return [];
  }

  return data as SubmissionRecord[];
}

export async function createOwnershipClaim(
  userId: string,
  input: OwnershipClaimInput
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  if (await isUserSuspended(supabase, userId)) {
    return {
      ok: false,
      error: "Your account is currently suspended and cannot submit ownership claims.",
    };
  }

  const { error } = await supabase.from("verification_records").insert({
    product_id: input.productId,
    profile_id: userId,
    verification_type: input.verificationType,
    status: "pending",
    evidence_reference: input.evidenceReference,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
