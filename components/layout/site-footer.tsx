import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle bg-surface mt-16">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-deep text-citron font-display font-bold text-sm"
              >
                N
              </span>
              <span className="font-display font-bold text-ink">
                NaijaDirectory
              </span>
            </div>
            <p className="mt-2 max-w-md text-xs text-ink-muted leading-relaxed">
              A free, community-supported discovery and launch platform for
              Nigerian-built SaaS products, mobile apps, APIs, and digital tools.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-ink-muted">
            <Link href="/about" className="hover:text-ink transition-colors">
              About
            </Link>
            <Link href="/guidelines" className="hover:text-ink transition-colors">
              Eligibility &amp; Guidelines
            </Link>
            <Link href="/privacy" className="hover:text-ink transition-colors">
              Privacy Policy
            </Link>
            <Link href="/cookies" className="hover:text-ink transition-colors">
              Cookie Policy
            </Link>
            <Link href="/privacy#delete-data" className="hover:text-ink transition-colors">
              Data Deletion
            </Link>
            <Link href="/terms" className="hover:text-ink transition-colors">
              Terms
            </Link>
          </nav>
        </div>

        <div className="mt-8 border-t border-border-subtle pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-ink-muted">
          <p>
            Standard listings are currently free to submit; optional paid
            featured placements may be introduced later with clear pricing.
          </p>
          <p>© {new Date().getFullYear()} NaijaDirectory</p>
        </div>
      </div>
    </footer>
  );
}

