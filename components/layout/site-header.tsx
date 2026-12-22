import Link from "next/link";
import { Plus, Bell, ShieldCheck } from "lucide-react";
import type { SessionContext } from "@/modules/authentication/service";
import { canAccessAdmin } from "@/lib/permissions/roles";
import { Avatar } from "@/components/ui/avatar";
import { BrandLogo } from "@/components/ui/brand-logo";
import { NavDrawer } from "./nav-drawer";

interface SiteHeaderProps {
  session?: SessionContext | null;
  unreadCount?: number;
}

export function SiteHeader({ session, unreadCount = 0 }: SiteHeaderProps) {
  const isAdmin = canAccessAdmin(session?.profile?.role);
  const displayName = session?.profile?.display_name ?? "Builder";

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-5">
          <NavDrawer session={session} unreadCount={unreadCount} />

          <Link href="/" className="flex items-center group">
            <BrandLogo
              tone="light"
              size="md"
              textClassName="hidden sm:inline"
              className="[&_svg]:transition-transform group-hover:[&_svg]:scale-105"
            />
          </Link>

          <nav
            className="hidden md:flex items-center gap-1 ml-2"
            aria-label="Main navigation"
          >
            <Link
              href="/founders"
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
            >
              Founders
            </Link>
            <Link
              href="/categories"
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
            >
              Categories
            </Link>
            <Link
              href="/blog"
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
            >
              Blog
            </Link>
            <Link
              href="/collections"
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
            >
              Collections
            </Link>
            <Link
              href="/explore?sort=most_upvoted"
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
            >
              Top Voted Products
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard/products/new"
            aria-label="Submit a product"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Submit</span>
          </Link>

          <Link
            href={session ? "/dashboard/notifications" : "/auth/sign-in"}
            aria-label="Notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink hover:bg-surface-muted transition-colors"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-deep px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          {session ? (
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Link
                  href="/admin"
                  className="hidden sm:inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-emerald-deep hover:bg-surface-muted transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin
                </Link>
              )}
              <Link
                href="/profile"
                aria-label="My profile"
                title={displayName}
                className="rounded-full hover:ring-2 hover:ring-emerald-deep/30 transition-all"
              >
                <Avatar
                  src={session.profile?.avatar_url}
                  name={displayName}
                  size="md"
                />
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/auth/sign-up"
                className="inline-flex items-center rounded-full bg-emerald-deep px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
              >
                Join
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
