import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/modules/admin/audit";

export interface EmailTemplateRow {
  id: string;
  template_key: string;
  name: string;
  subject: string;
  body_html: string;
  description: string | null;
  is_active: boolean;
  updated_at: string;
}

export async function getAdminNotificationsData(userId: string) {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return {
      notifications: [],
      templates: [] as EmailTemplateRow[],
      preferences: {
        email_product_updates: true,
        email_comments: true,
        email_launch_updates: true,
        email_platform_announcements: false,
      },
    };
  }

  const [notifRes, templatesRes, prefsRes] = await Promise.all([
    adminClient
      .from("notifications")
      .select("*")
      .eq("profile_id", userId)
      .order("created_at", { ascending: false })
      .limit(50),
    adminClient
      .from("email_templates")
      .select("*")
      .order("name", { ascending: true }),
    adminClient
      .from("notification_preferences")
      .select("*")
      .eq("profile_id", userId)
      .maybeSingle(),
  ]);

  return {
    notifications: notifRes.data ?? [],
    templates: (templatesRes.data ?? []) as EmailTemplateRow[],
    preferences: (prefsRes.data as {
      email_product_updates: boolean;
      email_comments: boolean;
      email_launch_updates: boolean;
      email_platform_announcements: boolean;
    } | null) ?? {
      email_product_updates: true,
      email_comments: true,
      email_launch_updates: true,
      email_platform_announcements: false,
    },
  };
}

export async function updateEmailTemplate(params: {
  actorUserId: string;
  templateId: string;
  subject: string;
  bodyHtml: string;
  isActive: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { error } = await adminClient
    .from("email_templates")
    .update({
      subject: params.subject.trim(),
      body_html: params.bodyHtml.trim(),
      is_active: params.isActive,
      updated_by: params.actorUserId,
    })
    .eq("id", params.templateId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "email_template_updated",
    targetType: "email_template",
    targetId: params.templateId,
  });

  return { ok: true };
}

export async function markAllAdminNotificationsRead(
  userId: string
): Promise<void> {
  const adminClient = createSupabaseAdminClient();
  await adminClient
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("profile_id", userId)
    .is("read_at", null);
}
