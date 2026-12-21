"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import { moderationDecisionSchema } from "@/lib/validation/submissions";
import {
  executeSubmissionModeration,
  flagSubmissionForReview,
} from "@/modules/admin/submissions";
import type { UserRole } from "@/types/domain";

export async function moderateSubmissionAction(params: {
  submissionId: string;
  nextStatus: string;
  reviewNotes?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminPermission("manage_submissions");

  const parsed = moderationDecisionSchema.safeParse({
    submissionId: params.submissionId,
    nextStatus: params.nextStatus,
    reviewNotes: params.reviewNotes || undefined,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const result = await executeSubmissionModeration({
    actorUserId: session.userId,
    actorRole: (session.profile?.role ?? "member") as UserRole,
    submissionId: parsed.data.submissionId,
    nextStatus: parsed.data.nextStatus,
    reviewNotes: parsed.data.reviewNotes,
  });

  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath("/admin/submissions");
    revalidatePath(`/admin/submissions/${params.submissionId}`);
    revalidatePath("/admin/products");
    revalidatePath("/dashboard/products");
    revalidatePath("/explore");
    revalidatePath("/");
  }

  return result;
}

export async function flagSubmissionAction(params: {
  submissionId: string;
  flagReason: string;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminPermission("manage_submissions");

  if (!params.flagReason || params.flagReason.trim().length < 5) {
    return { ok: false, error: "Please provide a clear flag reason." };
  }

  const result = await flagSubmissionForReview({
    actorUserId: session.userId,
    submissionId: params.submissionId,
    flagReason: params.flagReason.trim(),
  });

  if (result.ok) {
    revalidatePath("/admin/submissions");
    revalidatePath(`/admin/submissions/${params.submissionId}`);
  }

  return result;
}

export async function moderateSubmissionFormAction(formData: FormData) {
  await moderateSubmissionAction({
    submissionId: String(formData.get("submissionId") ?? ""),
    nextStatus: String(formData.get("nextStatus") ?? ""),
    reviewNotes: String(formData.get("reviewNotes") ?? "") || undefined,
  });
}
