"use server";

import { revalidatePath } from "next/cache";
import { requireAdminOrModeratorSession } from "@/modules/authentication/service";
import { moderationDecisionSchema } from "@/lib/validation/submissions";
import { applyModerationDecision } from "@/modules/moderation/service";
import type { UserRole } from "@/types/domain";

export async function moderateSubmissionFormAction(formData: FormData) {
  const session = await requireAdminOrModeratorSession();

  const parsed = moderationDecisionSchema.safeParse({
    submissionId: formData.get("submissionId"),
    nextStatus: formData.get("nextStatus"),
    reviewNotes: formData.get("reviewNotes") || undefined,
  });

  if (!parsed.success) {
    return;
  }

  await applyModerationDecision({
    actorUserId: session.userId,
    actorRole: (session.profile?.role ?? "member") as UserRole,
    submissionId: parsed.data.submissionId,
    nextStatus: parsed.data.nextStatus,
    reviewNotes: parsed.data.reviewNotes,
  });

  revalidatePath("/admin/submissions");
  revalidatePath("/dashboard/products");
  revalidatePath("/explore");
  revalidatePath("/");
}
