"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  isConfirmationExpired,
  readConfirmationMetadata,
  verifyPayloadIntegrity,
} from "@/lib/mcp/confirmation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import type { SupabaseClient } from "@supabase/supabase-js";

const uuidSchema = z.string().uuid();

const ACTIVE_SUBMITTED_STATUSES = [
  "pending",
  "under_review",
  "changes_requested",
] as const;

export interface ConfirmDraftResult {
  ok: boolean;
  error?: string;
  submissionId?: string;
  productName?: string;
  duplicateWarning?: string;
}

/**
 * Pure server-side helper (testable with an injected SupabaseClient) that
 * verifies ownership, payload integrity, expiration, and single-use state,
 * then atomically transitions a draft MCP submission from `draft` -> `pending`.
 */
export async function confirmDraftSubmissionForUser(params: {
  userId: string;
  submissionId: string;
  supabase: SupabaseClient;
  nowMs?: number;
}): Promise<ConfirmDraftResult> {
  const idParsed = uuidSchema.safeParse(params.submissionId);
  if (!idParsed.success) {
    return { ok: false, error: "Invalid submission ID." };
  }

  const { data: profile } = await params.supabase
    .from("profiles")
    .select("account_status")
    .eq("id", params.userId)
    .maybeSingle();

  if (profile?.account_status === "suspended") {
    return {
      ok: false,
      error: "Your account is currently suspended and cannot submit products.",
    };
  }

  const { data: submission, error: fetchError } = await params.supabase
    .from("product_submissions")
    .select("id, submitted_by, status, submitted_payload")
    .eq("id", idParsed.data)
    .eq("submitted_by", params.userId)
    .maybeSingle();

  if (fetchError || !submission) {
    return { ok: false, error: "Submission not found." };
  }

  if (submission.status !== "draft") {
    return {
      ok: false,
      error: "This submission has already been confirmed or is no longer a draft.",
    };
  }

  const payload = (submission.submitted_payload ?? {}) as Record<
    string,
    unknown
  >;
  const confirmation = readConfirmationMetadata(payload);
  if (!confirmation) {
    return {
      ok: false,
      error: "Invalid confirmation metadata on this submission.",
    };
  }

  if (confirmation.confirmedAt || confirmation.confirmedVia) {
    return {
      ok: false,
      error: "This submission has already been confirmed.",
    };
  }

  if (isConfirmationExpired(confirmation, params.nowMs)) {
    return {
      ok: false,
      error:
        "This confirmation window has expired. Please prepare a new submission from your AI assistant.",
    };
  }

  if (!verifyPayloadIntegrity(payload, confirmation)) {
    return {
      ok: false,
      error: "Submission integrity check failed. Please prepare a new submission.",
    };
  }

  const canonicalDomain =
    typeof payload.canonicalDomain === "string" ? payload.canonicalDomain : "";
  if (canonicalDomain) {
    const { data: activeDuplicate } = await params.supabase
      .from("product_submissions")
      .select("id, status")
      .eq("submitted_by", params.userId)
      .in("status", [...ACTIVE_SUBMITTED_STATUSES])
      .eq("submitted_payload->>canonicalDomain", canonicalDomain)
      .limit(1)
      .maybeSingle();

    if (activeDuplicate) {
      return {
        ok: false,
        error: `You already have an active submission (${activeDuplicate.status}) for ${canonicalDomain}.`,
      };
    }
  }

  const confirmedAt = new Date(params.nowMs ?? Date.now()).toISOString();
  const updatedPayload: Record<string, unknown> = {
    ...payload,
    mcpConfirmation: {
      ...confirmation,
      confirmedAt,
      confirmedByUserId: params.userId,
      confirmedVia: "browser",
    },
  };

  // Atomic conditional transition: succeeds ONLY while status = 'draft'
  // and submitted_by = caller. Replays affect 0 rows.
  const { data: updated, error: updateError } = await params.supabase
    .from("product_submissions")
    .update({
      status: "pending",
      submitted_payload: updatedPayload,
    })
    .eq("id", idParsed.data)
    .eq("submitted_by", params.userId)
    .eq("status", "draft")
    .select("id")
    .maybeSingle();

  if (updateError || !updated) {
    if (updateError?.code === "23505") {
      return {
        ok: false,
        error: "You already have an active submission for this product domain.",
      };
    }
    return {
      ok: false,
      error:
        "This submission has already been confirmed and submitted for review.",
    };
  }

  const productName = String(payload.name ?? "Product");
  const duplicateWarning = payload.duplicateDetected
    ? `A listing with domain ${canonicalDomain} already exists. Your submission has been flagged for moderator review.`
    : undefined;

  return {
    ok: true,
    submissionId: updated.id as string,
    productName,
    duplicateWarning,
  };
}

export async function confirmDraftSubmissionAction(formData: FormData) {
  const session = await requireAuthenticatedSession();
  const submissionId = String(formData.get("submissionId") ?? "").trim();

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect(`/dashboard/products/confirm/${encodeURIComponent(submissionId)}?error=unavailable`);
  }

  const result = await confirmDraftSubmissionForUser({
    userId: session.userId,
    submissionId,
    supabase,
  });

  if (!result.ok) {
    redirect(
      `/dashboard/products/confirm/${encodeURIComponent(submissionId)}?error=${encodeURIComponent(
        result.error ?? "Confirmation failed."
      )}`
    );
  }

  revalidatePath("/dashboard/products");
  const query = new URLSearchParams({
    type: "founder",
    name: result.productName ?? "Product",
  });
  if (result.duplicateWarning) {
    query.set("warning", result.duplicateWarning);
  }
  redirect(`/dashboard/products/submitted?${query.toString()}`);
}
