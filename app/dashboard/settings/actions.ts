"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { updateNotificationPreferences } from "@/modules/notifications/service";

export async function saveNotificationPreferencesAction(formData: FormData) {
  const session = await requireAuthenticatedSession();

  await updateNotificationPreferences(session.userId, {
    email_product_updates: formData.get("email_product_updates") === "on",
    email_comments: formData.get("email_comments") === "on",
    email_launch_updates: formData.get("email_launch_updates") === "on",
    email_platform_announcements:
      formData.get("email_platform_announcements") === "on",
  });

  revalidatePath("/dashboard/settings");
}
