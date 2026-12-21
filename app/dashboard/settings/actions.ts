"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { updateNotificationPreferences } from "@/modules/notifications/service";

export interface SettingsActionState {
  error?: string;
  success?: string;
}

export async function saveNotificationPreferencesAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const session = await requireAuthenticatedSession();

  const result = await updateNotificationPreferences(session.userId, {
    email_product_updates: formData.get("email_product_updates") === "on",
    email_comments: formData.get("email_comments") === "on",
    email_launch_updates: formData.get("email_launch_updates") === "on",
    email_platform_announcements:
      formData.get("email_platform_announcements") === "on",
  });

  if (!result.ok) {
    return { error: result.error ?? "Could not save preferences." };
  }

  revalidatePath("/dashboard/settings");
  revalidatePath("/profile");
  revalidatePath("/dashboard/profile");
  return { success: "Notification preferences saved." };
}
