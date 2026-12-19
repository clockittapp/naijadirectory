import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { canAccessAdmin } from "@/lib/permissions/roles";
import type { Profile } from "@/types/domain";

export interface SessionContext {
  userId: string;
  email: string | null;
  profile: Profile | null;
}

export async function getCurrentSession(): Promise<SessionContext | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    userId: user.id,
    email: user.email ?? null,
    profile: (profile as Profile | null) ?? null,
  };
}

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

