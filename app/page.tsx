import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  Rocket,
  Plus,
  BadgeCheck,
  Sparkles,
  ArrowRight,
  Layers,
} from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getDirectoryOverview } from "@/modules/products/queries";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Badge } from "@/components/ui/badge";
import { ProductCard } from "@/components/products/product-card";

export default async function HomePage() {
  const [session, overview] = await Promise.all([
    getCurrentSession(),
    getDirectoryOverview(),
  ]);

  const isPreview = overview.source === "dev_preview";

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Search & Filter Bar */}
        <form action="/explore" method="GET" className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="search"
              name="q"
              placeholder="Search Nigerian SaaS, APIs, fintech, AI tools..."
              aria-label="Search Nigerian digital products"
              className="h-12 w-full rounded-2xl border border-border-subtle bg-surface pl-11 pr-4 text-sm text-ink placeholder:text-ink-muted shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-deep"
            />
          </div>
          <Link
            href="/explore"
            aria-label="Open directory filters"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-deep text-citron shadow-xs hover:bg-emerald-forest transition-colors"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Link>
        </form>

        {/* Obsidian Spotlight Hero Banner */}
        <section className="mt-5 spotlight-mesh relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white shadow-sm">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-citron backdrop-blur-sm border border-white/10">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Built by Nigerian Founders · Free to Submit at Launch
            </div>

            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-4xl leading-tight">
              Discover, launch &amp; support Nigerian digital products.
            </h1>

            <p className="mt-3 text-sm sm:text-base text-white/90 leading-relaxed">
              A searchable directory and launchpad for SaaS platforms,
              mobile apps, APIs, and software built by Nigerian teams at home
              and in the diaspora.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard/products/new"
                className="inline-flex items-center gap-2 rounded-xl bg-citron px-5 py-2.5 text-sm font-semibold text-ink hover:bg-citron-hover transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Submit Your Product
              </Link>
              <Link
                href="/explore"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition-colors border border-white/15"
              >
                Explore Directory
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Quick Action Tiles */}
        <section className="mt-5 grid grid-cols-3 gap-3">
          <Link
            href="/explore"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-surface p-4 text-center hover:border-emerald-deep/30 transition-colors"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F4EA] text-emerald-deep">
              <Layers className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold text-ink">
              Browse Directory
            </span>
          </Link>

          <Link
            href="/explore?sort=launching_now"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-surface p-4 text-center hover:border-emerald-deep/30 transition-colors"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1FAD4] text-[#3F590B]">
              <Rocket className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold text-ink">
              Launching Now
            </span>
          </Link>

          <Link
            href="/guidelines"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-surface p-4 text-center hover:border-emerald-deep/30 transition-colors"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0369A1]">
              <BadgeCheck className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold text-ink">
              Eligibility Rules
            </span>
          </Link>
        </section>

        {/* Category Pills */}
        <section className="mt-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-ink">
              Discover by Category
            </h2>
            <Link
              href="/categories"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              All categories &gt;
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <Link
              href="/explore"
              className="shrink-0 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white"
            >
              All Products
            </Link>
            {overview.categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="shrink-0 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink-muted hover:text-ink hover:border-emerald-deep/30 transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Launching Now */}
        {overview.launching.length > 0 && (
          <section className="mt-7">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-ink">
                  Launching Now
                </h2>
                <Badge variant="citron">Live</Badge>
              </div>
              <Link
                href="/explore?sort=launching_now"
                className="text-xs font-semibold text-emerald-deep hover:underline"
              >
                See all &gt;
              </Link>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {overview.launching.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                />
              ))}
            </div>
          </section>
        )}

        {/* Trending Nigerian Products */}
        <section className="mt-8">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-ink">
                Trending Nigerian Products
              </h2>
              {isPreview && <Badge variant="default">Dev Preview</Badge>}
            </div>
            <Link
              href="/explore?sort=trending"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              Explore full catalogue &gt;
            </Link>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {overview.trending.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}
          </div>
        </section>

        {/* Founder Call to Action */}
        <section className="mt-10 rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Building a Nigerian digital product?
            </h2>
            <p className="mt-1 text-sm text-ink-muted max-w-xl">
              Standard directory listings are currently free to submit with no
              hidden fees. Optional paid featured placements may be offered in
              the future.
            </p>
          </div>
          <Link
            href="/dashboard/products/new"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-deep px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-forest transition-colors"
          >
            <Plus className="h-4 w-4" />
            List Your Product
          </Link>
        </section>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
