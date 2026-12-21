import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendTransactionalEmail } from "@/lib/email/resend";

export interface AuditLogInput {
  actorProfileId: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  previousStatus?: string | null;
  newStatus?: string | null;
  notes?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Records an immutable administrative action in public.audit_logs.
 */
export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    const adminClient = createSupabaseAdminClient();
    await adminClient.from("audit_logs").insert({
      actor_profile_id: input.actorProfileId,
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId ?? null,
      metadata: {
        previous_status: input.previousStatus ?? null,
        new_status: input.newStatus ?? null,
        notes: input.notes ?? null,
        ...(input.metadata ?? {}),
      },
    });
  } catch {
    // Do not crash caller if logging fails in unconfigured environments
  }
}

function interpolateTemplate(
  template: string,
  variables: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    return variables[key] ?? "";
  });
}

/**
 * Creates an in-app notification and dispatches a transactional email using
 * the editable email_templates table when configured.
 */
export async function dispatchAdminNotification(params: {
  recipientProfileId: string;
  type: string;
  title: string;
  body: string;
  targetUrl?: string;
  templateKey?: string;
  templateVars?: Record<string, string>;
}): Promise<void> {
  try {
    const adminClient = createSupabaseAdminClient();

    await adminClient.from("notifications").insert({
      profile_id: params.recipientProfileId,
      type: params.type,
      title: params.title,
      body: params.body,
      target_url: params.targetUrl ?? null,
    });

    if (!params.templateKey) return;

    const [{ data: template }, { data: authUser }] = await Promise.all([
      adminClient
        .from("email_templates")
        .select("subject, body_html, is_active")
        .eq("template_key", params.templateKey)
        .maybeSingle(),
      adminClient.auth.admin.getUserById(params.recipientProfileId),
    ]);

    const email = authUser?.user?.email;
    if (!email || !template || !template.is_active) return;

    const vars = params.templateVars ?? {};
    const subject = interpolateTemplate(String(template.subject), vars);
    const html = interpolateTemplate(String(template.body_html), vars);

    await sendTransactionalEmail({
      to: email,
      subject,
      html,
    });
  } catch {
    // Best-effort email & notification dispatch
  }
}
