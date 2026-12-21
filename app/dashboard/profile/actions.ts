"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { founderProfileSchema } from "@/lib/validation/founders";
import { updateFounderProfile } from "@/modules/founders/service";

export interface ProfileActionState {
  error?: string;
  success?: string;
}

export async function updateFounderProfileAction(
  _prevState: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const session = await requireAuthenticatedSession();

  const parsed = founderProfileSchema.safeParse({
    displayName: formData.get("displayName"),
    username: formData.get("username"),
    bio: formData.get("bio") || undefined,
    location: formData.get("location") || undefined,
    websiteUrl: formData.get("websiteUrl") || undefined,
    xHandle: formData.get("xHandle") || undefined,
    linkedinUrl: formData.get("linkedinUrl") || undefined,
    githubHandle: formData.get("githubHandle") || undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid profile fields.",
    };
  }

  const result = await updateFounderProfile(session.userId, parsed.data);
  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/profile");
  revalidatePath("/profile/edit");
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
  revalidatePath(`/founders/${parsed.data.username}`);
  return { success: "Founder profile updated successfully." };
}
