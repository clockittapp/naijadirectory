import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border-subtle/80 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center group">
          <BrandLogo
            tone="light"
            size="md"
            className="[&_svg]:transition-transform group-hover:[&_svg]:scale-105"
          />
        </Link>

        <nav
          aria-label="Landing navigation"
          className="hidden md:flex items-center gap-1 rounded-full border border-border-subtle bg-canvas/80 px-2 py-1"
        >
          <a
            href="#showcase"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface transition-colors"
          >
            Showcase
          </a>
          <a
            href="#how-it-works"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface transition-colors"
          >
            How it Works
          </a>
          <a
            href="#capabilities"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface transition-colors"
          >
            Platform
          </a>
          <Link
            href="/explore"
            className="rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface transition-colors"
          >
            Directory
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/auth/sign-in"
            className="inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/auth/sign-up"
            className="group inline-flex h-9 items-center gap-2 rounded-full bg-obsidian pl-4 pr-1.5 text-xs font-semibold text-white hover:bg-emerald-deep transition-colors shadow-sm"
          >
            <span>Get Started</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#00B140] text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
