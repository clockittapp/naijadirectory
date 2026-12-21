import type { Metadata } from "next";
import {
  getRolePermissionOverrides,
  requireAdminOrModeratorSession,
} from "@/modules/authentication/service";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AdminShell } from "@/components/admin/shell";

export const metadata: Metadata = {
  title: "Admin Dashboard | NaijaDirectory",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdminOrModeratorSession();
  const permissionOverrides = await getRolePermissionOverrides(
    session.profile?.role
  );

  let pendingSubmissionsCount = 0;
  let unreadNotificationsCount = 0;
  let openReportsCount = 0;

  try {
    const adminClient = createSupabaseAdminClient();
    const [subRes, notifRes, reportRes] = await Promise.all([
      adminClient
        .from("product_submissions")
        .select("id", { count: "exact", head: true })
        .in("status", ["pending", "under_review"]),
      adminClient
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("profile_id", session.userId)
        .is("read_at", null),
      adminClient
        .from("reports")
        .select("id", { count: "exact", head: true })
        .eq("status", "open"),
    ]);

    pendingSubmissionsCount = subRes.count ?? 0;
    unreadNotificationsCount = notifRes.count ?? 0;
    openReportsCount = reportRes.count ?? 0;
  } catch {
    // Graceful fallback when Supabase admin env is not configured
  }

  return (
    <AdminShell
      profile={session.profile}
      email={session.email}
      permissionOverrides={permissionOverrides}
      pendingSubmissionsCount={pendingSubmissionsCount}
      unreadNotificationsCount={unreadNotificationsCount}
      openReportsCount={openReportsCount}
    >
      {children}
    </AdminShell>
  );
}
