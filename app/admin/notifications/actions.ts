"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import {
  markAllAdminNotificationsRead,
  updateEmailTemplate,
} from "@/modules/admin/notifications";
import { updateNotificationPreferences } from "@/modules/notifications/service";

export async function markAllReadServerAction() {
  const session = await requireAdminPermission("manage_notifications");
  await markAllAdminNotificationsRead(session.userId);
  revalidatePath("/admin/notifications");
  revalidatePath("/admin");
  return { ok: true };
}

export async function updateAdminNotifPrefsAction(params: {
  email_product_updates: boolean;
  email_comments: boolean;
  email_launch_updates: boolean;
  email_platform_announcements: boolean;
}) {
  const session = await requireAdminPermission("manage_notifications");
  const res = await updateNotificationPreferences(session.userId, params);
  if (res.ok) revalidatePath("/admin/notifications");
  return res;
}

export async function updateEmailTemplateServerAction(params: {
  templateId: string;
  subject: string;
  bodyHtml: string;
  isActive: boolean;
}) {
  const session = await requireAdminPermission("manage_notifications");
  const res = await updateEmailTemplate({
    actorUserId: session.userId,
    ...params,
  });
  if (res.ok) revalidatePath("/admin/notifications");
  return res;
}

