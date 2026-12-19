"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { launchSubmissionSchema } from "@/lib/validation/community";
import { createLaunchSubmission } from "@/modules/launches/service";

export interface LaunchActionState {
  error?: string;
  success?: string;
}

export async function submitLaunchAction(
  _prevState: LaunchActionState,
  formData: FormData
): Promise<LaunchActionState> {
  const session = await requireAuthenticatedSession();

  const parsed = launchSubmissionSchema.safeParse({
    productId: formData.get("productId"),
    title: formData.get("title"),
    description: formData.get("description"),
    launchDate: formData.get("launchDate") || undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your launch details.",
    };
  }

  const result = await createLaunchSubmission(session.userId, parsed.data);
  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/dashboard/launches");
  return {
    success:
      "Launch submitted for review! Once approved, it will appear on /launches.",
  };
}
