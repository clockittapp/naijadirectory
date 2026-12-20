"use client";

import * as React from "react";
import Link from "next/link";
import {
  Menu,
  X,
  Search,
  ChevronDown,
  ChevronRight,
  Plus,
  Bell,
  Award,
  Layers,
  Rocket,
  Compass,
  Users,
  BadgeCheck,
  User,
  ShieldCheck,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { SessionContext } from "@/modules/authentication/service";
import { canAccessAdmin } from "@/lib/permissions/roles";

interface NavDrawerProps {
  session?: SessionContext | null;
  unreadCount?: number;
}

export function NavDrawer({ session, unreadCount = 0 }: NavDrawerProps) {
  const [open, setOpen] = React.useState(false);
  const [bestOpen, setBestOpen] = React.useState(true);
  const isAdmin = canAccessAdmin(session?.profile?.role);
  const displayName = session?.profile?.display_name ?? "Builder";

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={open}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink hover:bg-surface-muted transition-colors cursor-pointer"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-surface overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          {/* Drawer Top Bar */}
          <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4 sm:px-6 shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink hover:bg-surface-muted transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-obsidian text-white font-display font-bold text-sm">
                  N
                </span>
                <span className="font-display text-base font-bold text-ink">
                  NaijaDirectory
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/products/new"
                onClick={() => setOpen(false)}
                aria-label="Submit a product"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Submit</span>
              </Link>

              <Link
                href={session ? "/dashboard/notifications" : "/auth/sign-in"}
                onClick={() => setOpen(false)}
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink hover:bg-surface-muted transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-deep px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>

              {session ? (
                <Link
                  href="/dashboard/profile"
                  onClick={() => setOpen(false)}
                  aria-label="My profile"
                >
                  <Avatar
                    src={session.profile?.avatar_url}
                    name={displayName}
                    size="sm"
                  />
                </Link>
              ) : (
                <Link
                  href="/auth/sign-in"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center rounded-full bg-emerald-deep px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>

          {/* Drawer Body */}
          <div className="mx-auto w-full max-w-2xl flex-1 px-5 py-6 space-y-6">
            {/* Search */}
            <form action="/explore" method="GET" onSubmit={() => setOpen(false)}>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  name="q"
                  placeholder="Search Nigerian products, APIs, founders..."
                  aria-label="Search Nigerian products"
                  className="h-11 w-full rounded-full border border-border-subtle bg-surface-muted/70 pl-11 pr-4 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-emerald-deep"
                />
              </div>
            </form>

            {/* Best Products Accordion */}
            <div>
              <button
                type="button"
                onClick={() => setBestOpen((prev) => !prev)}
                className="flex w-full items-center justify-between py-2 text-left font-display text-base font-bold text-ink cursor-pointer"
              >
                <span>Best Products</span>
                <ChevronDown
                  className={`h-4 w-4 text-ink-muted transition-transform ${
                    bestOpen ? "rotate-0" : "-rotate-90"
                  }`}
                />
              </button>

              {bestOpen && (
                <div className="mt-2 space-y-3 pl-1">
                  <Link
                    href="/explore?sort=most_upvoted"
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-3 rounded-2xl p-2 hover:bg-surface-muted transition-colors"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-obsidian text-white">
                      <Award className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Top Upvoted Products
                      </p>
                      <p className="text-xs text-ink-muted">
                        Community-ranked Nigerian software and tools
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/categories"
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-3 rounded-2xl p-2 hover:bg-surface-muted transition-colors"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep">
                      <Layers className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Categories
                      </p>
                      <p className="text-xs text-ink-muted">
                        Fintech, Developer Tools, AI, EdTech &amp; more
                      </p>
                    </div>
                  </Link>
                </div>
              )}
            </div>

            {/* Primary Nav Links */}
            <nav aria-label="Drawer navigation" className="divide-y divide-border-subtle/70 border-t border-border-subtle">
              <Link
                href="/launches"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <Rocket className="h-4 w-4 text-ink-muted" />
                  Launches
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/explore"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <Compass className="h-4 w-4 text-ink-muted" />
                  Explore Directory
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/founders"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <Users className="h-4 w-4 text-ink-muted" />
                  Founders
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/collections"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <Layers className="h-4 w-4 text-ink-muted" />
                  Collections
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/guidelines"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <BadgeCheck className="h-4 w-4 text-ink-muted" />
                  Eligibility &amp; Guidelines
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href={session ? "/dashboard/profile" : "/auth/sign-in"}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <User className="h-4 w-4 text-ink-muted" />
                  {session ? "My profile" : "Sign in"}
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between py-4 text-base font-semibold text-emerald-deep"
                >
                  <span className="inline-flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4" />
                    Admin Moderation
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
"use client";

import * as React from "react";
import Link from "next/link";
import {
  Menu,
  X,
  Search,
  ChevronDown,
  ChevronRight,
  Plus,
  Bell,
  Award,
  Layers,
  Rocket,
  Compass,
  Users,
  BadgeCheck,
  User,
  ShieldCheck,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { SessionContext } from "@/modules/authentication/service";
import { canAccessAdmin } from "@/lib/permissions/roles";

interface NavDrawerProps {
  session?: SessionContext | null;
  unreadCount?: number;
}

export function NavDrawer({ session, unreadCount = 0 }: NavDrawerProps) {
  const [open, setOpen] = React.useState(false);
  const [bestOpen, setBestOpen] = React.useState(true);
  const isAdmin = canAccessAdmin(session?.profile?.role);
  const displayName = session?.profile?.display_name ?? "Builder";

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={open}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink hover:bg-surface-muted transition-colors cursor-pointer"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-surface overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          {/* Drawer Top Bar */}
          <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4 sm:px-6 shrink-0">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink hover:bg-surface-muted transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-deep text-citron font-display font-bold text-sm">
                  N
                </span>
                <span className="font-display text-base font-bold text-ink">
                  NaijaDirectory
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/dashboard/products/new"
                onClick={() => setOpen(false)}
                aria-label="Submit a product"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-full border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Submit</span>
              </Link>

              <Link
                href={session ? "/dashboard/notifications" : "/auth/sign-in"}
                onClick={() => setOpen(false)}
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface text-ink hover:bg-surface-muted transition-colors"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-deep px-1 text-[10px] font-bold text-citron">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>

              {session ? (
                <Link
                  href="/dashboard/profile"
                  onClick={() => setOpen(false)}
                  aria-label="My profile"
                >
                  <Avatar
                    src={session.profile?.avatar_url}
                    name={displayName}
                    size="sm"
                  />
                </Link>
              ) : (
                <Link
                  href="/auth/sign-in"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center rounded-full bg-emerald-deep px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>

          {/* Drawer Body */}
          <div className="mx-auto w-full max-w-2xl flex-1 px-5 py-6 space-y-6">
            {/* Search */}
            <form action="/explore" method="GET" onSubmit={() => setOpen(false)}>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  name="q"
                  placeholder="Search Nigerian products, APIs, founders..."
                  aria-label="Search Nigerian products"
                  className="h-11 w-full rounded-full border border-border-subtle bg-surface-muted/70 pl-11 pr-4 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-emerald-deep"
                />
              </div>
            </form>

            {/* Best Products Accordion */}
            <div>
              <button
                type="button"
                onClick={() => setBestOpen((prev) => !prev)}
                className="flex w-full items-center justify-between py-2 text-left font-display text-base font-bold text-ink cursor-pointer"
              >
                <span>Best Products</span>
                <ChevronDown
                  className={`h-4 w-4 text-ink-muted transition-transform ${
                    bestOpen ? "rotate-0" : "-rotate-90"
                  }`}
                />
              </button>

              {bestOpen && (
                <div className="mt-2 space-y-3 pl-1">
                  <Link
                    href="/explore?sort=most_upvoted"
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-3 rounded-2xl p-2 hover:bg-surface-muted transition-colors"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1FAD4] text-emerald-deep">
                      <Award className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Top Upvoted Products
                      </p>
                      <p className="text-xs text-ink-muted">
                        Community-ranked Nigerian software and tools
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/categories"
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-3 rounded-2xl p-2 hover:bg-surface-muted transition-colors"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4EA] text-emerald-deep">
                      <Layers className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        Categories
                      </p>
                      <p className="text-xs text-ink-muted">
                        Fintech, Developer Tools, AI, EdTech &amp; more
                      </p>
                    </div>
                  </Link>
                </div>
              )}
            </div>

            {/* Primary Nav Links */}
            <nav aria-label="Drawer navigation" className="divide-y divide-border-subtle/70 border-t border-border-subtle">
              <Link
                href="/launches"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <Rocket className="h-4 w-4 text-ink-muted" />
                  Launches
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/explore"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <Compass className="h-4 w-4 text-ink-muted" />
                  Explore Directory
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/founders"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <Users className="h-4 w-4 text-ink-muted" />
                  Founders
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/collections"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <Layers className="h-4 w-4 text-ink-muted" />
                  Collections
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href="/guidelines"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <BadgeCheck className="h-4 w-4 text-ink-muted" />
                  Eligibility &amp; Guidelines
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              <Link
                href={session ? "/dashboard/profile" : "/auth/sign-in"}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between py-4 text-base font-semibold text-ink hover:text-emerald-deep transition-colors"
              >
                <span className="inline-flex items-center gap-3">
                  <User className="h-4 w-4 text-ink-muted" />
                  {session ? "My profile" : "Sign in"}
                </span>
                <ChevronRight className="h-4 w-4 text-ink-muted" />
              </Link>

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between py-4 text-base font-semibold text-emerald-deep"
                >
                  <span className="inline-flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4" />
                    Admin Moderation
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}

