import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  LogOut,
  Package,
  Rocket,
  Shield,
} from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getDashboardStats } from "@/modules/directory/service";
import {
  getNotificationPreferences,
  getUserNotifications,
} from "@/modules/notifications/service";
import { signOutAction } from "@/app/(auth)/auth/actions";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FounderProfileForm } from "@/components/forms/founder-profile-form";
import { NotificationSettingsForm } from "@/components/forms/notification-settings-form";

export const metadata: Metadata = {
  title: "My Profile",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ProfilePage() {
  const session = await requireAuthenticatedSession();
  const [stats, prefs, notifications] = await Promise.all([
    getDashboardStats(session.userId),
    getNotificationPreferences(session.userId),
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

            <div className="flex flex-wrap items-center gap-2">
              {username && (
                <Link
                  href={`/founders/${username}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
                >
                  Public profile
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </form>
            </div>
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

        {/* Profile Details & Picture Upload */}
        <section id="edit-profile">
          <h2 className="font-display text-lg font-bold text-ink mb-3">
            Profile Details &amp; Picture
          </h2>
          <FounderProfileForm profile={session.profile} />
        </section>

        {/* Notification & Account Settings */}
        <section id="settings">
          <h2 className="font-display text-lg font-bold text-ink mb-3">
            Settings
          </h2>
          <NotificationSettingsForm
            initialPrefs={prefs}
            email={session.email}
          />
        </section>

        {/* Privacy & Account Data */}
        <Card className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-emerald-deep">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-display text-sm font-bold text-ink">
                Privacy &amp; Account Data
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Review our privacy policy or request permanent deletion of your
                account data.
              </p>
            </div>
          </div>
          <Link
            href="/privacy#delete-data"
            className="inline-flex shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
          >
            Manage data
          </Link>
        </Card>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
