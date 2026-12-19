"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { markNotificationRead } from "@/modules/notifications/service";

export async function markNotificationReadAction(formData: FormData) {
  const session = await requireAuthenticatedSession();
  const id = String(formData.get("notificationId") ?? "");
  if (!id) return;

  await markNotificationRead(session.userId, id);
  revalidatePath("/dashboard/notifications");
}
