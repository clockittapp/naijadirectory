import Image from "next/image";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  Mail,
  MessageSquare,
  ChevronUp,
  Plus,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import {
  getActiveFeaturedPlacements,
  getDirectoryOverview,
  type FeaturedPlacementType,
} from "@/modules/products/queries";
import { getPublicLaunches } from "@/modules/launches/service";
import { getUserNotifications } from "@/modules/notifications/service";
import { getHomepageSponsoredSlots } from "@/modules/sponsored/service";
import {
  getUserOwnedProductIds,
  getUserVotedProductIds,
} from "@/modules/community/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { ScrollToTopButton } from "@/components/layout/scroll-to-top-button";
import { Badge } from "@/components/ui/badge";
import { ProductCard } from "@/components/products/product-card";
import { ProductLogo } from "@/components/ui/product-logo";
import {
  buildItemListJsonLd,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  serializeJsonLd,
} from "@/lib/seo";
import { LandingPage } from "@/components/landing/landing-page";

const PLACEMENT_LABELS: Record<FeaturedPlacementType, string> = {
  weekly_spotlight: "Weekly Spotlight",
  product_of_the_day: "Product of the Day",
  homepage_featured: "Featured",
};

export default async function HomePage() {
  const [session, overview, launches, featuredPlacements] =
    await Promise.all([
      getCurrentSession(),
      getDirectoryOverview(),
      getPublicLaunches(),
      getActiveFeaturedPlacements(),
    ]);

  const structuredData = [
    buildOrganizationJsonLd(),
    buildWebSiteJsonLd(),
    ...(overview.trending.length > 0
      ? [
          buildItemListJsonLd({
            name: "Trending Nigerian Digital Products",
            description:
              "Top-trending Nigerian-built SaaS products, mobile apps, APIs, and digital tools on NaijaLaunches.",
            path: "/",
            items: overview.trending.map((p) => ({
              name: p.name,
              path: `/products/${p.slug}`,
              description: p.tagline,
            })),
          }),
        ]
      : []),
  ];

  if (!session) {
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
        <LandingPage
          overview={overview}
          launches={launches}
          featuredPlacements={featuredPlacements}
        />
      </>
    );
  }

  const [notifications, votedIds, ownedIds, sponsoredSlots] = await Promise.all([
    getUserNotifications(session.userId),
    getUserVotedProductIds(session.userId),
    getUserOwnedProductIds(session.userId),
    getHomepageSponsoredSlots(),
  ]);
  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const isPreview = overview.source === "dev_preview";
  const displayName = session?.profile?.display_name ?? "Builder";
  const featuredLaunches = overview.launching.slice(0, 2);
  const moreLaunches = overview.launching.slice(2);

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <SiteHeader session={session} unreadCount={unreadCount} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 px-4 pt-4 sm:px-6 sm:pt-5"
      >
        {/* Hero Header with Inset Search Bar */}
        <section className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 text-ink">
          <div>
            <p className="text-xs font-medium text-ink-muted">
              {session ? `Hey ${displayName}!` : "Welcome to NaijaLaunches"}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink max-w-md leading-tight">
              Let&apos;s find your best Nigerian product!
            </h1>
          </div>

          <form
            action="/explore"
            method="GET"
            className="mt-4 flex items-center gap-2 rounded-xl border border-border-subtle bg-canvas p-1.5 pl-3.5"
          >
            <Search
              className="h-4 w-4 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              placeholder="Search SaaS, APIs, fintech, AI tools..."
              aria-label="Search Nigerian digital products"
              className="h-9 w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <Link
              href="/explore"
              aria-label="Open directory filters"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-deep text-white hover:bg-emerald-forest transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Link>
          </form>
        </section>

        {/* Category Pills */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          <Link
            href="/explore"
            className="shrink-0 rounded-full bg-emerald-deep px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
          >
            All Products
          </Link>
          {overview.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="shrink-0 rounded-full border border-border-subtle bg-surface px-4 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:border-emerald-deep/40 transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {/* Top Products Launching Today */}
        {overview.launching.length > 0 && (
          <section className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-bold text-ink">
                  Launching Today
                </h2>
                {isPreview && <Badge variant="emerald">Dev Preview</Badge>}
              </div>
              <Link
                href="/launches"
                className="text-xs font-semibold text-ink-muted hover:text-emerald-deep transition-colors"
              >
                All launches
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {featuredLaunches.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="featured"
                  initialVoted={votedIds.has(product.id)}
                  isOwner={ownedIds.has(product.id)}
                />
              ))}
            </div>

            {moreLaunches.length > 0 && (
              <div className="mt-3 space-y-2.5">
                {moreLaunches.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    rank={index + 3}
                    variant="row"
                    initialVoted={votedIds.has(product.id)}
                    isOwner={ownedIds.has(product.id)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Weekly Spotlight & Featured Placements (managed in /admin/featured) */}
        {featuredPlacements.length > 0 && (
          <section className="mt-6" aria-label="Spotlights and featured products">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-ink">
                Spotlights &amp; Featured
              </h2>
              <Link
                href="/explore?sort=featured"
                className="text-xs font-semibold text-ink-muted hover:text-emerald-deep transition-colors"
              >
                All featured
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {featuredPlacements.map((placement) => (
                <div key={placement.id} className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 px-1">
                    <Badge variant="emerald">
                      {PLACEMENT_LABELS[placement.placement_type]}
                    </Badge>
                    {placement.title && (
                      <span className="text-xs font-semibold text-ink truncate">
                        {placement.title}
                      </span>
                    )}
                  </div>
                  <ProductCard
                    product={placement.product}
                    variant="featured"
                    initialVoted={votedIds.has(placement.product.id)}
                    isOwner={ownedIds.has(placement.product.id)}
                  />
                  {placement.note && (
                    <p className="px-1 text-xs text-ink-muted">
                      {placement.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Trending Nigerian Products */}
        <section className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-ink">
              Trending Products
            </h2>
            <Link
              href="/explore?sort=trending"
              className="text-xs font-semibold text-ink-muted hover:text-emerald-deep transition-colors"
            >
              View all
            </Link>
          </div>

          {overview.trending.length === 0 ? (
            <div className="rounded-3xl border border-border-subtle bg-surface p-8 text-center shadow-[0_4px_20px_rgba(13,17,14,0.04)]">
              <p className="font-display text-base font-semibold text-ink">
                No products published yet
              </p>
              <p className="mt-1 text-xs text-ink-muted max-w-md mx-auto">
                Be the first Nigerian founder to submit a SaaS, API, or digital
                product to NaijaLaunches.
              </p>
              <Link
                href="/dashboard/products/new"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-deep px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Submit your product
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {overview.trending.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  rank={index + 1}
                  variant="row"
                  initialVoted={votedIds.has(product.id)}
                  isOwner={ownedIds.has(product.id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Sponsored Placement Slot(s) (editable from /admin/featured) */}
        {sponsoredSlots.length > 0 && (
          <div className="mt-6 space-y-3">
            {sponsoredSlots.map((slot) => (
              <section
                key={slot.id}
                aria-label={`Sponsored placement: ${slot.title}`}
                className="rounded-2xl border border-emerald-border bg-emerald-soft/45 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <Image
                    src={slot.logoUrl}
                    alt={`${slot.title} logo`}
                    width={48}
                    height={48}
                    unoptimized
                    className="h-12 w-12 shrink-0 rounded-xl border border-emerald-border bg-surface object-cover"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-emerald-border bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-deep">
                        {slot.badgeText}
                      </span>
                      {slot.labelText && (
                        <span className="text-[11px] font-medium text-ink-muted">
                          {slot.labelText}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1 font-display text-sm sm:text-base font-bold text-ink leading-snug">
                      {slot.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">
                      {slot.description}
                    </p>
                  </div>
                </div>
                <a
                  href={slot.ctaUrl}
                  target={slot.ctaUrl.startsWith("http") ? "_blank" : undefined}
                  rel={
                    slot.ctaUrl.startsWith("http")
                      ? "noopener noreferrer sponsored"
                      : undefined
                  }
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
                >
                  {slot.ctaLabel}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </section>
            ))}
          </div>
        )}

        {/* Newest Products */}
        {overview.newest.length > 0 && (
          <section className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-ink">
                Newest Products
              </h2>
              <Link
                href="/explore?sort=newest"
                className="text-xs font-semibold text-ink-muted hover:text-emerald-deep transition-colors"
              >
                View all
              </Link>
            </div>

            <div className="space-y-2.5">
              {overview.newest.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  rank={index + 1}
                  variant="row"
                  initialVoted={votedIds.has(product.id)}
                  isOwner={ownedIds.has(product.id)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Active Launches & Community Threads */}
        {launches.length > 0 && (
          <section className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-ink">
                Recent Launch Threads
              </h2>
              <Link
                href="/launches"
                className="text-xs font-semibold text-ink-muted hover:text-emerald-deep transition-colors"
              >
                All threads
              </Link>
            </div>

            <div className="relative pl-6 space-y-3 before:absolute before:left-2 before:top-3 before:bottom-3 before:w-px before:bg-border-subtle">
              {launches.slice(0, 4).map((launch, index) => (
                <Link
                  key={launch.id}
                  href={`/launches/${launch.slug}`}
                  className="group relative block rounded-2xl border border-border-subtle bg-surface p-4 shadow-[0_2px_10px_rgba(13,17,14,0.03)] hover:border-emerald-deep/35 transition-all"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[22px] top-5 h-3 w-3 rounded-full border-2 ${
                      index === 0
                        ? "border-emerald-deep bg-emerald-deep"
                        : "border-obsidian bg-surface"
                    }`}
                  />
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <ProductLogo
                      src={launch.product.logo_url}
                      name={launch.product.name}
                      size="xs"
                      rounded="full"
                    />
                    <span className="font-semibold text-ink">
                      {launch.product.name}
                    </span>
                    <span>·</span>
                    <span className="text-emerald-deep font-medium">
                      {launch.product.category_name}
                    </span>
                  </div>
                  <p className="mt-1.5 font-display text-sm font-bold text-ink group-hover:text-emerald-deep transition-colors">
                    {launch.title}
                  </p>
                  <div className="mt-2.5 flex items-center gap-4 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-ink">
                      <ChevronUp
                        className="h-3.5 w-3.5 text-emerald-deep"
                        aria-hidden="true"
                      />
                      {launch.vote_count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      Discuss
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <Link
                href="/launches"
                className="flex flex-1 items-center justify-center rounded-full border border-border-subtle bg-surface py-2.5 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
              >
                View all launches
              </Link>
              <Link
                href="/dashboard/products/new"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-deep py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Submit your product
              </Link>
            </div>
          </section>
        )}

        {/* Inline Digest Banner (placed directly before Top Product Categories & Footer) */}
        <section className="mt-8 rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep border border-emerald-border">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                Get the best Nigerian launches in your inbox
              </h2>
              <p className="text-xs text-ink-muted">
                Weekly digest of verified SaaS, APIs, and founder launches.
              </p>
            </div>
          </div>
          <Link
            href={session ? "/dashboard/settings" : "/auth/sign-up"}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-emerald-deep px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
          >
            Subscribe
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>
      </main>

      <SiteFooter />
      <MobileBottomNav />
      <ScrollToTopButton />
    </div>
  );
}
