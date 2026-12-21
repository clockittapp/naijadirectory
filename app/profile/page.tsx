import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Package,
  Rocket,
  Settings,
  Shield,
  UserCog,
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

        {/* Profile Details & Picture Link */}
        <section id="edit-profile">
          <Link href="/profile/edit" className="block group">
            <Card className="p-5 flex items-center justify-between gap-4 hover:border-emerald-deep/40 transition-colors">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-emerald-deep">
                  <UserCog className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-bold text-ink group-hover:text-emerald-deep transition-colors">
                    Profile Details &amp; Picture
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Edit your display name, username, bio, social links, and
                    profile photo.
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink group-hover:bg-surface-muted transition-colors">
                Edit profile
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Card>
          </Link>
        </section>

        {/* Notification & Account Settings Accordion */}
        <section id="settings">
          <details className="group rounded-3xl border border-border-subtle bg-surface shadow-[0_4px_20px_rgba(13,17,14,0.04)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-emerald-deep">
                  <Settings className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-bold text-ink">
                    Settings
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Manage your email preferences and notification settings.
                  </p>
                </div>
              </div>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="border-t border-border-subtle p-5">
              <NotificationSettingsForm
                initialPrefs={prefs}
                email={session.email}
              />
            </div>
          </details>
        </section>

        {/* Privacy & Account Data Accordion */}
        <section id="privacy-data">
          <details className="group rounded-3xl border border-border-subtle bg-surface shadow-[0_4px_20px_rgba(13,17,14,0.04)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-emerald-deep">
                  <Shield className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-bold text-ink">
                    Privacy &amp; Account Data
                  </h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Review privacy controls or request deletion of your account
                    data.
                  </p>
                </div>
              </div>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="border-t border-border-subtle p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <p className="text-xs text-ink-muted">
                Review our privacy policy or request permanent deletion of your
                account data.
              </p>
              <Link
                href="/privacy#delete-data"
                className="inline-flex shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
              >
                Manage data
              </Link>
            </div>
          </details>
        </section>

        {/* Sign Out at Bottom */}
        <div className="pt-2 flex justify-end">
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
