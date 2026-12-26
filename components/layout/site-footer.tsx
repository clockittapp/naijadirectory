import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { KeyboardShortcutsTrigger } from "@/components/layout/keyboard-shortcuts-trigger";
import { BrandLogo } from "@/components/ui/brand-logo";
import { DEV_PREVIEW_CATEGORIES } from "@/modules/products/dev-preview";

export function SiteFooter() {
  const categories = DEV_PREVIEW_CATEGORIES;

  return (
    <footer className="border-t border-border-subtle bg-surface text-ink mt-10">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {/* Top Product Categories */}
        <section aria-label="Top Product Categories" className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2.5">
            Top Product Categories
          </h2>
          <div className="divide-y divide-border-subtle">
            {categories.map((cat) => (
              <details key={cat.id} className="group py-2.5">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-ink hover:text-emerald-deep transition-colors">
                  <span>{cat.name}</span>
                  <ChevronDown className="h-4 w-4 text-ink-muted transition-transform group-open:rotate-180" />
                </summary>
                <div className="mt-2 flex flex-col gap-1.5 pl-1 text-xs text-ink-muted">
                  {cat.description && <p>{cat.description}</p>}
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-deep hover:underline w-fit"
                  >
                    Browse {cat.name} →
                  </Link>
                </div>
              </details>
            ))}
          </div>
        </section>

        <div className="border-t border-border-subtle pt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <BrandLogo tone="light" size="sm" />
            <p className="mt-2 max-w-md text-xs text-ink-muted leading-relaxed">
              A free, community-supported discovery and launch platform for
              Nigerian-built SaaS products, mobile apps, APIs, and digital tools.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-ink-muted"
          >
            <Link href="/blog" className="hover:text-ink transition-colors">
              Blog
            </Link>
            <Link href="/about" className="hover:text-ink transition-colors">
              About
            </Link>
            <Link href="/contact" className="hover:text-ink transition-colors">
              Contact
            </Link>
            <Link
              href="/guidelines"
              className="hover:text-ink transition-colors"
            >
              Eligibility &amp; Guidelines
            </Link>
            <Link href="/mcp" className="hover:text-ink transition-colors">
              MCP Guide
            </Link>
            <Link href="/privacy" className="hover:text-ink transition-colors">
              Privacy Policy
            </Link>
            <Link href="/cookies" className="hover:text-ink transition-colors">
              Cookie Policy
            </Link>
            <Link
              href="/privacy#delete-data"
              className="hover:text-ink transition-colors"
            >
              Data Deletion
            </Link>
            <Link href="/terms" className="hover:text-ink transition-colors">
              Terms
            </Link>
          </nav>
        </div>

        <div className="mt-6 border-t border-border-subtle pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-ink-muted">
          <p>
            Standard listings are currently free to submit; optional paid
            featured placements may be introduced later with clear pricing.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <KeyboardShortcutsTrigger />
            <p>© {new Date().getFullYear()} NaijaLaunches</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
