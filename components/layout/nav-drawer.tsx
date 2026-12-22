"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Menu,
  X,
  Search,
  ChevronRight,
  Award,
  BookOpen,
  Layers,
  Rocket,
  Compass,
  Users,
  BadgeCheck,
  User,
  ShieldCheck,
  Grid2x2,
} from "lucide-react";
import type { SessionContext } from "@/modules/authentication/service";
import { canAccessAdmin } from "@/lib/permissions/roles";

interface NavDrawerProps {
  session?: SessionContext | null;
  unreadCount?: number;
}

const PRIMARY_LINKS = [
  { href: "/launches", label: "Launches", icon: Rocket },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/founders", label: "Founders", icon: Users },
  { href: "/categories", label: "Categories", icon: Grid2x2 },
] as const;

export function NavDrawer({ session }: NavDrawerProps) {
  const [open, setOpen] = React.useState(false);
  const isAdmin = canAccessAdmin(session?.profile?.role);

  React.useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        aria-controls="mobile-nav-dropdown"
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink hover:bg-surface-muted transition-colors cursor-pointer"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-x-0 top-16 bottom-0 z-50 flex flex-col">
            {/* Backdrop */}
            <div
              className="fixed inset-x-0 top-16 bottom-0 bg-obsidian/40 backdrop-blur-xs"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />

            {/* Dropdown Panel */}
            <div
              id="mobile-nav-dropdown"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              className="relative z-10 w-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border-subtle bg-surface shadow-xl"
            >
              <div className="mx-auto w-full max-w-2xl px-4 py-4 sm:px-6 space-y-4">
                {/* Primary Desktop-Equivalent Nav Links (always visible first) */}
                <nav
                  aria-label="Primary mobile navigation"
                  className="grid grid-cols-1 divide-y divide-border-subtle/70"
                >
                  {PRIMARY_LINKS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between py-3 text-sm font-semibold text-ink hover:text-emerald-deep transition-colors"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Icon className="h-4 w-4 text-emerald-deep" aria-hidden="true" />
                          {item.label}
                        </span>
                        <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      </Link>
                    );
                  })}
                </nav>

                {/* Search */}
                <form action="/explore" method="GET" onSubmit={() => setOpen(false)}>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      name="q"
                      placeholder="Search Nigerian products, APIs, founders..."
                      aria-label="Search Nigerian products"
                      className="h-10 w-full rounded-full border border-border-subtle bg-surface-muted/70 pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-emerald-deep"
                    />
                  </div>
                </form>

                {/* Secondary Links */}
                <nav
                  aria-label="More navigation"
                  className="divide-y divide-border-subtle/70 border-t border-border-subtle"
                >
                  <Link
                    href="/explore?sort=most_upvoted"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-ink hover:text-emerald-deep transition-colors"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Award className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      Top Upvoted Products
                    </span>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </Link>

                  <Link
                    href="/collections"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-ink hover:text-emerald-deep transition-colors"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Layers className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      Collections
                    </span>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </Link>

                  <Link
                    href="/blog"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-ink hover:text-emerald-deep transition-colors"
                  >
                    <span className="inline-flex items-center gap-3">
                      <BookOpen className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      Blog
                    </span>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </Link>

                  <Link
                    href="/guidelines"
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-ink hover:text-emerald-deep transition-colors"
                  >
                    <span className="inline-flex items-center gap-3">
                      <BadgeCheck className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      Eligibility &amp; Guidelines
                    </span>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </Link>

                  <Link
                    href={session ? "/profile" : "/auth/sign-in"}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between py-3 text-sm font-medium text-ink hover:text-emerald-deep transition-colors"
                  >
                    <span className="inline-flex items-center gap-3">
                      <User className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                      {session ? "My profile" : "Sign in"}
                    </span>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </Link>

                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between py-3 text-sm font-semibold text-emerald-deep"
                    >
                      <span className="inline-flex items-center gap-3">
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        Admin Dashboard
                      </span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                </nav>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
