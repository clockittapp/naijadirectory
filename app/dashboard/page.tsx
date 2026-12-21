import Link from "next/link";
import { Plus, Rocket, Package, LogOut, Settings, ShieldCheck } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { canAccessAdmin } from "@/lib/permissions/roles";
import { getDashboardStats } from "@/modules/directory/service";
import { signOutAction } from "@/app/(auth)/auth/actions";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";

export default async function DashboardPage() {
  const session = await requireAuthenticatedSession();
  const stats = await getDashboardStats(session.userId);
  const displayName = session.profile?.display_name ?? "Builder";
  const role = session.profile?.role ?? "member";

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <Avatar
              src={session.profile?.avatar_url}
              name={displayName}
              size="lg"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-ink">
                  Hello, {displayName}
                </h1>
                <Badge variant="emerald" className="uppercase">
                  {role}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                Manage your Nigerian digital product listings, launches, and
                saved tools.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {canAccessAdmin(session.profile?.role) && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-deep px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Dashboard
              </Link>
            )}
            <Link
              href="/dashboard/products/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-deep transition-colors"
            >
              <Plus className="h-4 w-4" />
              Submit Product (Free)
            </Link>
            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </form>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <Link href="/dashboard/products" className="block">
            <Card className="p-5 hover:border-emerald-deep/40 transition-colors h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">
                  My Products
                </span>
                <Package className="h-4 w-4 text-emerald-deep" />
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-ink">
                {stats.productCount}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Owned products &amp; submission status →
              </p>
            </Card>
          </Link>

          <Link href="/dashboard/analytics" className="block">
            <Card className="p-5 hover:border-emerald-deep/40 transition-colors h-full">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">
                  Launches &amp; Analytics
                </span>
                <Rocket className="h-4 w-4 text-emerald-deep" />
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-ink">
                {stats.launchCount}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                View clicks, views &amp; launches →
              </p>
            </Card>
          </Link>

          <Link href="/dashboard/profile" className="block">
            <Card className="p-5 hover:border-emerald-deep/40 transition-colors h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-muted">
                Profile &amp; Settings
              </span>
              <Settings className="h-4 w-4 text-emerald-deep" />
            </div>
            <p className="mt-3 font-mono text-xs text-ink truncate">
              @{session.profile?.username ?? "pending"}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Edit public founder profile →
            </p>
            </Card>
          </Link>
        </div>
      </main>

      <MobileBottomNav />
    </div>
  );
}

