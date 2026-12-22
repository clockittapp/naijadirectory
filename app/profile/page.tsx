import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  ChevronRight,
  LogOut,
  Package,
  Rocket,
} from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getDashboardStats } from "@/modules/directory/service";
import { getUserNotifications } from "@/modules/notifications/service";
import { signOutAction } from "@/app/(auth)/auth/actions";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "My Profile",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ProfilePage() {
  const session = await requireAuthenticatedSession();
  const [stats, notifications] = await Promise.all([
    getDashboardStats(session.userId),
    getUserNotifications(session.userId),
  ]);

  const unreadCount = notifications.filter((n) => !n.read_at).length;
  const displayName = session.profile?.display_name ?? "Builder";
  const username = session.profile?.username;
  const role = session.profile?.role ?? "member";

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} unreadCount={unreadCount} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        {/* Profile Header Card */}
        <Card className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar
                src={session.profile?.avatar_url}
                name={displayName}
                size="lg"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl font-bold text-ink">
                    {displayName}
                  </h1>
                  <Badge variant="emerald" className="uppercase">
                    {role}
                  </Badge>
                </div>
                {username && (
                  <p className="font-mono text-xs text-ink-muted mt-0.5">
                    @{username}
                  </p>
                )}
                {session.email && (
                  <p className="text-xs text-ink-muted mt-0.5">
                    {session.email}
                  </p>
                )}
              </div>
            </div>

            {username && (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/founders/${username}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
                >
                  Public profile
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </Card>

        {/* Quick Workspace Shortcuts */}
        <div className="grid grid-cols-3 gap-3">
          <Link href="/dashboard/products" className="block">
            <Card className="p-4 hover:border-emerald-deep/40 transition-colors h-full">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Products</span>
                <Package className="h-4 w-4 text-emerald-deep" />
              </div>
              <p className="mt-2 font-display text-xl font-bold text-ink">
                {stats.productCount}
              </p>
            </Card>
          </Link>

          <Link href="/dashboard/launches" className="block">
            <Card className="p-4 hover:border-emerald-deep/40 transition-colors h-full">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Launches</span>
                <Rocket className="h-4 w-4 text-emerald-deep" />
              </div>
              <p className="mt-2 font-display text-xl font-bold text-ink">
                {stats.launchCount}
              </p>
            </Card>
          </Link>

          <Link href="/dashboard/notifications" className="block">
            <Card className="p-4 hover:border-emerald-deep/40 transition-colors h-full">
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Unread</span>
                <Bell className="h-4 w-4 text-emerald-deep" />
              </div>
              <p className="mt-2 font-display text-xl font-bold text-ink">
                {unreadCount}
              </p>
            </Card>
          </Link>
        </div>

        {/* Unboxed Profile Navigation List */}
        <nav
          aria-label="Profile settings navigation"
          className="divide-y divide-border-subtle border-y border-border-subtle"
        >
          <Link
            href="/profile/edit"
            className="group flex items-center justify-between py-4 text-sm font-semibold text-ink hover:text-emerald-deep transition-colors"
          >
            <span>Profile Details &amp; Picture</span>
            <ChevronRight
              className="h-4 w-4 text-ink-muted group-hover:text-emerald-deep transition-colors"
              aria-hidden="true"
            />
          </Link>

          <Link
            href="/dashboard/settings"
            className="group flex items-center justify-between py-4 text-sm font-semibold text-ink hover:text-emerald-deep transition-colors"
          >
            <span>Settings</span>
            <ChevronRight
              className="h-4 w-4 text-ink-muted group-hover:text-emerald-deep transition-colors"
              aria-hidden="true"
            />
          </Link>

          <Link
            href="/privacy#delete-data"
            className="group flex items-center justify-between py-4 text-sm font-semibold text-ink hover:text-emerald-deep transition-colors"
          >
            <span>Privacy &amp; Account Data</span>
            <ChevronRight
              className="h-4 w-4 text-ink-muted group-hover:text-emerald-deep transition-colors"
              aria-hidden="true"
            />
          </Link>
        </nav>

        {/* Sign Out at Bottom */}
        <div className="pt-2">
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-xs font-semibold text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
