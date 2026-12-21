"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";

const NAV_LINKS = [
  { label: "Showcase", href: "#showcase", isAnchor: true },
  { label: "How it Works", href: "#how-it-works", isAnchor: true },
  { label: "Platform", href: "#capabilities", isAnchor: true },
  { label: "Directory", href: "/explore", isAnchor: false },
] as const;

export function LandingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-border-subtle/80 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex min-w-0 items-center group"
        >
          <BrandLogo
            tone="light"
            size="sm"
            className="sm:hidden [&_svg]:transition-transform group-hover:[&_svg]:scale-105"
          />
          <BrandLogo
            tone="light"
            size="md"
            className="hidden sm:inline-flex [&_svg]:transition-transform group-hover:[&_svg]:scale-105"
          />
        </Link>

        <nav
          aria-label="Landing navigation"
          className="hidden md:flex items-center gap-1 rounded-full border border-border-subtle bg-canvas/80 px-2 py-1"
        >
          {NAV_LINKS.map((item) =>
            item.isAnchor ? (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface transition-colors"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface transition-colors"
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/auth/sign-in"
            className="hidden sm:inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/auth/sign-up"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-deep px-3.5 sm:px-4 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
          >
            <span>Get Started</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-canvas text-ink hover:bg-surface-muted transition-colors md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="landing-mobile-menu"
          className="border-t border-border-subtle bg-surface px-4 pb-4 pt-3 md:hidden"
        >
          <nav aria-label="Mobile landing navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) =>
              item.isAnchor ? (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors"
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border-subtle pt-3">
            <Link
              href="/auth/sign-in"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex h-10 items-center justify-center rounded-full border border-border-subtle bg-canvas px-4 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/auth/sign-up"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-emerald-deep px-4 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
            >
              <span>Create Account</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
