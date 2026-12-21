import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/modules/admin/audit";
import type { AdminPermission } from "@/types/domain";

export interface SiteContentRow {
  id: string;
  section_key: string;
  title: string;
  content: Record<string, unknown>;
  is_published: boolean;
  updated_at: string;
}

export interface PlatformSettingRow {
  id: string;
  setting_key: string;
  value: Record<string, unknown>;
  updated_at: string;
}

export interface AuditLogRow {
  id: string;
  actor_profile_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  actorName: string;
  actorUsername: string;
}

export async function getSiteContentList(): Promise<SiteContentRow[]> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return [];
  }

  const { data } = await adminClient
    .from("site_content")
    .select("*")
    .order("section_key", { ascending: true });

  return (data ?? []) as SiteContentRow[];
}

export async function updateSiteContentSection(params: {
  actorUserId: string;
  id: string;
  title: string;
  contentJson: string;
  isPublished: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(params.contentJson) as Record<string, unknown>;
  } catch {
    return { ok: false, error: "Content must be valid JSON." };
  }

  const adminClient = createSupabaseAdminClient();
  const { error } = await adminClient
    .from("site_content")
    .update({
      title: params.title.trim(),
      content: parsed,
      is_published: params.isPublished,
      updated_by: params.actorUserId,
    })
    .eq("id", params.id);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "site_content_updated",
    targetType: "site_content",
    targetId: params.id,
    notes: params.title,
  });

  return { ok: true };
}

export async function getPlatformSettingsData(): Promise<{
  settings: PlatformSettingRow[];
  rolePermissions: { role: string; permissions: Record<AdminPermission, boolean> }[];
  adminAccounts: {
    id: string;
    display_name: string;
    username: string;
    role: string;
  }[];
}> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return { settings: [], rolePermissions: [], adminAccounts: [] };
  }

  const [settingsRes, permsRes, adminsRes] = await Promise.all([
    adminClient.from("platform_settings").select("*").order("setting_key"),
    adminClient.from("role_permissions").select("role, permissions").order("role"),
    adminClient
      .from("profiles")
      .select("id, display_name, username, role")
      .in("role", ["moderator", "admin", "super_admin"])
      .order("role"),
  ]);

  return {
    settings: (settingsRes.data ?? []) as PlatformSettingRow[],
    rolePermissions: (permsRes.data ?? []) as {
      role: string;
      permissions: Record<AdminPermission, boolean>;
    }[],
    adminAccounts: (adminsRes.data ?? []) as {
      id: string;
      display_name: string;
      username: string;
      role: string;
    }[],
  };
}

export async function updatePlatformSetting(params: {
  actorUserId: string;
  settingKey: string;
  valueJson: string;
}): Promise<{ ok: boolean; error?: string }> {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(params.valueJson) as Record<string, unknown>;
  } catch {
    return { ok: false, error: "Setting value must be valid JSON." };
  }

  const adminClient = createSupabaseAdminClient();
  const { error } = await adminClient
    .from("platform_settings")
    .upsert(
      {
        setting_key: params.settingKey,
        value: parsed,
        updated_by: params.actorUserId,
      },
      { onConflict: "setting_key" }
    );

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "platform_setting_updated",
    targetType: "platform_settings",
    notes: params.settingKey,
  });

  return { ok: true };
}

export async function updateRolePermissions(params: {
  actorUserId: string;
  role: string;
  permissions: Record<AdminPermission, boolean>;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { error } = await adminClient.from("role_permissions").upsert(
    {
      role: params.role,
      permissions: params.permissions,
      updated_by: params.actorUserId,
    },
    { onConflict: "role" }
  );

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "role_permissions_updated",
    targetType: "role_permissions",
    notes: `Updated permissions for ${params.role}`,
  });

  return { ok: true };
}

export async function getAuditLogsList(query: {
  search?: string;
  action?: string;
  targetType?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: AuditLogRow[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(10, query.pageSize ?? 25));

  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return { items: [], total: 0, page, pageSize };
  }

  let q = adminClient
    .from("audit_logs")
    .select(
      `
      id, actor_profile_id, action, target_type, target_id, metadata, created_at,
      actor:actor_profile_id (display_name, username)
    `
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (query.action && query.action !== "all") {
    q = q.eq("action", query.action);
  }
  if (query.targetType && query.targetType !== "all") {
    q = q.eq("target_type", query.targetType);
  }

  const { data } = await q;

  let rows: AuditLogRow[] = (data ?? []).map((row) => {
    const actor = Array.isArray(row.actor) ? row.actor[0] : row.actor;
    return {
      id: row.id as string,
      actor_profile_id: (row.actor_profile_id as string | null) ?? null,
      action: row.action as string,
      target_type: row.target_type as string,
      target_id: (row.target_id as string | null) ?? null,
      metadata: (row.metadata as Record<string, unknown>) ?? {},
      created_at: row.created_at as string,
      actorName:
        (actor as { display_name?: string } | null)?.display_name ?? "System",
      actorUsername:
        (actor as { username?: string } | null)?.username ?? "system",
    };
  });

  if (query.search && query.search.trim()) {
    const term = query.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.action.toLowerCase().includes(term) ||
        r.target_type.toLowerCase().includes(term) ||
        r.actorName.toLowerCase().includes(term) ||
        JSON.stringify(r.metadata).toLowerCase().includes(term)
    );
  }

  const total = rows.length;
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    total,
    page,
    pageSize,
  };
}
