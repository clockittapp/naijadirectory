import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { DEV_PREVIEW_CATEGORIES } from "@/modules/products/dev-preview";

export function SiteFooter() {
  const categories = DEV_PREVIEW_CATEGORIES;

  return (
    <footer className="bg-obsidian text-white mt-16">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {/* Top Product Categories (Product Hunt dark footer style) */}
        <section aria-label="Top Product Categories" className="mb-10">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white/60 mb-3">
            Top Product Categories
          </h2>
          <div className="divide-y divide-white/10">
            {categories.map((cat) => (
              <details key={cat.id} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-white/90 hover:text-white transition-colors">
                  <span>{cat.name}</span>
                  <ChevronDown className="h-4 w-4 text-white/50 transition-transform group-open:rotate-180" />
                </summary>
                <div className="mt-2 flex flex-col gap-2 pl-1 text-xs text-white/70">
                  {cat.description && <p>{cat.description}</p>}
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-white hover:text-emerald-soft hover:underline w-fit"
                  >
                    Browse {cat.name} →
                  </Link>
                </div>
              </details>
            ))}
          </div>
        </section>

        <div className="border-t border-white/10 pt-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-deep text-white font-display font-bold text-sm"
              >
                N
              </span>
              <span className="font-display font-bold text-white">
                NaijaDirectory
              </span>
            </div>
            <p className="mt-2 max-w-md text-xs text-white/65 leading-relaxed">
              A free, community-supported discovery and launch platform for
              Nigerian-built SaaS products, mobile apps, APIs, and digital tools.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-white/70"
          >
            <Link href="/about" className="hover:text-white transition-colors">
              About
            </Link>
            <Link
              href="/guidelines"
              className="hover:text-white transition-colors"
            >
              Eligibility &amp; Guidelines
            </Link>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/cookies" className="hover:text-white transition-colors">
              Cookie Policy
            </Link>
            <Link
              href="/privacy#delete-data"
              className="hover:text-white transition-colors"
            >
              Data Deletion
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
          </nav>
        </div>

        <div className="mt-8 border-t border-white/10 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-white/50">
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
