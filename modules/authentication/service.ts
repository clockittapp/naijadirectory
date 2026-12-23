import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  canAccessAdmin,
  hasAdminPermission,
  isSuperAdmin,
} from "@/lib/permissions/roles";
import type { AdminPermission, Profile } from "@/types/domain";

export interface SessionContext {
  userId: string;
  email: string | null;
  profile: Profile | null;
}

export const getCurrentSession = cache(
  async (): Promise<SessionContext | null> => {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return null;
    }

    let user = null;
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        return null;
      }
      user = data.user;
    } catch {
      return null;
    }

    let resolvedProfile: Profile | null = null;
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      resolvedProfile = (profile as Profile | null) ?? null;
    } catch {
      resolvedProfile = null;
    }

    if (!resolvedProfile) {
      try {
        const { createSupabaseAdminClient } = await import(
          "@/lib/supabase/admin"
        );
        const adminClient = createSupabaseAdminClient();
        const { data: adminProfile } = await adminClient
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();
        resolvedProfile = (adminProfile as Profile | null) ?? null;
      } catch {
        // Admin client unavailable
      }
    }

    return {
      userId: user.id,
      email: user.email ?? null,
      profile: resolvedProfile,
    };
  }
);

export async function requireAuthenticatedSession(): Promise<SessionContext> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/auth/sign-in");
  }
  return session;
}

export async function requireAdminOrModeratorSession(): Promise<SessionContext> {
  const session = await requireAuthenticatedSession();
  if (!canAccessAdmin(session.profile?.role)) {
    redirect("/dashboard");
  }
  return session;
}

export async function requireSuperAdminSession(): Promise<SessionContext> {
  const session = await requireAdminOrModeratorSession();
  if (!isSuperAdmin(session.profile?.role)) {
    redirect("/admin");
  }
  return session;
}

export async function getRolePermissionOverrides(
  role: string | null | undefined
): Promise<Partial<Record<AdminPermission, boolean>> | null> {
  if (!role || !["moderator", "admin", "super_admin"].includes(role)) {
    return null;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("role_permissions")
    .select("permissions")
    .eq("role", role)
    .maybeSingle();

  return (data?.permissions as Partial<Record<AdminPermission, boolean>> | null) ?? null;
}

export async function requireAdminPermission(
  permission: AdminPermission
): Promise<SessionContext> {
  const session = await requireAdminOrModeratorSession();
  const role = session.profile?.role;
  const overrides = await getRolePermissionOverrides(role);

  if (!hasAdminPermission(role, permission, overrides)) {
    redirect("/admin");
  }

  return session;
}
