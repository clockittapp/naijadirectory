import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronUp,
  MessageSquare,
  Search,
  ShieldCheck,
  Tag,
  TrendingUp,
} from "lucide-react";
import type { DirectoryOverview } from "@/modules/products/types";
import type { LaunchSummary } from "@/modules/launches/service";
import { ProductLogo } from "@/components/ui/product-logo";

interface LandingHeroProps {
  overview: DirectoryOverview;
  launches: LaunchSummary[];
}

export function LandingHero({ overview, launches }: LandingHeroProps) {
  const spotlightProducts = (
    overview.launching.length > 0 ? overview.launching : overview.trending
  ).slice(0, 3);
  const topLaunch = launches[0] ?? null;

  return (
    <section
      id="showcase"
      className="relative overflow-hidden border-b border-border-subtle bg-canvas landing-grid-bg"
    >
      {/* Soft top emerald atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-80 max-w-4xl rounded-full bg-[radial-gradient(circle,rgba(0,177,64,0.14)_0%,rgba(15,81,50,0.05)_48%,transparent_72%)] blur-2xl"
      />

      <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Editorial Headline */}
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl sm:leading-[1.1]">
            Discover, Launch &amp;{" "}
            <span className="text-emerald-deep">Back Nigerian Tech.</span>
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm text-ink-muted sm:text-base leading-relaxed">
            The dedicated directory and launchpad for Nigerian-built SaaS,
            fintech APIs, AI tools, and mobile apps. Sign in or register to
            submit your product, upvote launches, and enter the workspace.
          </p>

          {/* Immediate Product Search (PRD 5.1) */}
          <form
            action="/explore"
            method="GET"
            className="mx-auto mt-5 flex max-w-lg items-center gap-2 rounded-full border border-border-subtle bg-surface p-1.5 pl-4 shadow-xs"
          >
            <Search
              className="h-4 w-4 shrink-0 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              placeholder="Search Nigerian SaaS, fintech, APIs, apps..."
              aria-label="Search Nigerian digital products"
              className="h-9 w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Primary Auth-to-App CTAs */}
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/auth/sign-up"
              className="group inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-emerald-deep px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-forest transition-colors"
            >
              <span>Create Free Account</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/auth/sign-in"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:border-emerald-deep/40 hover:bg-surface-muted transition-colors"
            >
              <span>Sign In to App</span>
              <ArrowRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            </Link>
          </div>

          <p className="mt-3 text-xs text-ink-muted">
            Standard listings are 100% free ·{" "}
            <Link
              href="/explore"
              className="font-semibold text-emerald-deep hover:underline"
            >
              Preview public directory →
            </Link>
          </p>
        </div>

        {/* Showcase */}
        <div className="relative mx-auto mt-8 max-w-5xl">
          {/* Callout Pin — Top Left (Desktop) */}
          <div className="hidden lg:flex items-center gap-2.5 absolute -left-3 top-6 z-20 rounded-2xl border border-border-subtle bg-surface px-3 py-2 shadow-xs">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-soft text-emerald-deep">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-bold text-ink">
                Verified Nigerian Roots
              </p>
              <p className="text-[10px] text-ink-muted">
                Vetted founder &amp; builder badges
              </p>
            </div>
          </div>

          {/* Callout Pin — Bottom Right (Desktop) */}
          <div className="hidden lg:flex items-center gap-2.5 absolute -right-3 bottom-6 z-20 rounded-2xl border border-border-subtle bg-surface px-3 py-2 shadow-xs">
            <div>
              <p className="text-[11px] font-bold text-ink">
                Zero-Fee Discovery
              </p>
              <p className="text-[10px] text-ink-muted">
                Free to submit &amp; launch today
              </p>
            </div>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-soft text-emerald-deep">
              <Tag className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <div className="grid grid-cols-1 items-stretch md:items-center gap-4 sm:grid-cols-2 md:grid-cols-12">
            {/* Left Satellite Card — Live Launch Thread */}
            <div className="order-2 sm:col-span-1 md:order-1 md:col-span-3">
              <div className="h-full rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-soft px-2.5 py-0.5 text-[10px] font-semibold text-emerald-deep">
                    Launch Thread
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface-muted px-2 py-0.5 font-mono text-[10px] font-semibold text-ink">
                    <ChevronUp className="h-3 w-3 text-emerald-deep" aria-hidden="true" />
                    {topLaunch?.vote_count ?? 0}
                  </span>
                </div>
                <p className="mt-2.5 font-display text-sm font-bold text-ink line-clamp-2">
                  {topLaunch?.title ??
                    "Introducing seamless Naira & USD API settlements"}
                </p>
                <p className="mt-1 text-xs text-ink-muted line-clamp-2">
                  {topLaunch?.product.name ?? "Paystack"} ·{" "}
                  {topLaunch?.product.category_name ?? "Fintech & Payments"}
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-deep" aria-hidden="true" />
                  <span>Join founder Q&amp;A</span>
                </div>
              </div>
            </div>

            {/* Centerpiece App Window */}
            <div className="order-1 sm:col-span-2 md:order-2 md:col-span-6 relative z-10">
              <div className="rounded-2xl border border-border-subtle bg-surface p-3.5 sm:p-5 text-ink shadow-sm">
                <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-deep" />
                    <span className="text-xs font-semibold text-ink">
                      NaijaDirectory App
                    </span>
                  </div>
                  <span className="rounded-full border border-emerald-border bg-emerald-soft px-2.5 py-0.5 text-[10px] font-medium text-emerald-deep">
                    Live Feed
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {spotlightProducts.map((product, index) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.slug}`}
                      className="group flex items-center justify-between gap-2.5 sm:gap-3 rounded-xl border border-border-subtle bg-canvas p-2.5 hover:bg-surface-muted hover:border-emerald-deep/30 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <ProductLogo
                          src={product.logo_url}
                          name={product.name}
                          size="sm"
                          rounded="lg"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-display text-sm font-bold text-ink group-hover:text-emerald-deep transition-colors">
                              {product.name}
                            </p>
                            {product.verification_status === "verified" && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 shrink-0 text-emerald-deep"
                                aria-label="Verified"
                              />
                            )}
                          </div>
                          <p className="truncate text-xs text-ink-muted">
                            {product.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-0.5">
                        <span className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                          <ChevronUp
                            className="h-3.5 w-3.5 text-emerald-deep"
                            aria-hidden="true"
                          />
                          {product.vote_count}
                        </span>
                        <span className="text-[10px] text-ink-muted">
                          #{index + 1} Today
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="mt-3 flex flex-col gap-1.5 pt-1.5 text-[11px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
                  <span>Sign in to upvote &amp; submit products</span>
                  <Link
                    href="/auth/sign-up"
                    className="inline-flex w-fit items-center gap-1 font-semibold text-emerald-deep hover:underline"
                  >
                    Enter workspace
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Satellite Card — Founder Analytics */}
            <div className="order-3 sm:col-span-1 md:order-3 md:col-span-3">
              <div className="h-full rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-ink-muted">
                    Founder Insights
                  </span>
                  <TrendingUp className="h-4 w-4 text-emerald-deep" aria-hidden="true" />
                </div>
                <p className="mt-2 font-display text-2xl font-extrabold text-ink">
                  {overview.categories.length} Verticals
                </p>
                <p className="text-[11px] text-ink-muted">
                  Real-time views &amp; outbound click tracking
                </p>
                {/* Mini bar chart */}
                <div
                  aria-hidden="true"
                  className="mt-4 flex h-12 items-end gap-1.5"
                >
                  <span className="w-full rounded-t-md bg-emerald-soft h-5" />
                  <span className="w-full rounded-t-md bg-emerald-border h-7" />
                  <span className="w-full rounded-t-md bg-emerald-forest/60 h-8" />
                  <span className="w-full rounded-t-md bg-emerald-deep h-10" />
                  <span className="w-full rounded-t-md bg-[#00B140] h-12" />
                </div>
              </div>
            </div>
          </div>

          {/* Mobile & Tablet Trust Callouts */}
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:hidden">
            <div className="flex items-center gap-2.5 rounded-2xl border border-border-subtle bg-surface px-3.5 py-2.5 shadow-xs">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-soft text-emerald-deep">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold text-ink">
                  Verified Nigerian Roots
                </p>
                <p className="text-[11px] text-ink-muted">
                  Vetted founder &amp; builder badges
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-2xl border border-border-subtle bg-surface px-3.5 py-2.5 shadow-xs">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-soft text-emerald-deep">
                <Tag className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold text-ink">
                  Zero-Fee Discovery
                </p>
                <p className="text-[11px] text-ink-muted">
                  Free to submit &amp; launch today
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
