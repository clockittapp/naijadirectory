import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronUp,
  Compass,
  Layers,
  MessageSquare,
  Rocket,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import type {
  ActiveFeaturedPlacement,
  FeaturedPlacementType,
} from "@/modules/products/queries";
import type { DirectoryOverview } from "@/modules/products/types";
import { ProductLogo } from "@/components/ui/product-logo";
import { Badge } from "@/components/ui/badge";

interface LandingSectionsProps {
  overview: DirectoryOverview;
  featuredPlacements?: ActiveFeaturedPlacement[];
}

const PLACEMENT_LABELS: Record<FeaturedPlacementType, string> = {
  weekly_spotlight: "Weekly Spotlight",
  product_of_the_day: "Product of the Day",
  homepage_featured: "Featured",
};

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Register",
    description:
      "Create your free account with Google or email in seconds to unlock the builder workspace.",
  },
  {
    step: "02",
    title: "Submit",
    description:
      "Add your SaaS, API, or mobile app with clear Nigerian founder or builder verification.",
  },
  {
    step: "03",
    title: "Launch",
    description:
      "Go live on the daily launchpad, collect community upvotes, and host founder Q&A threads.",
  },
  {
    step: "04",
    title: "Grow",
    description:
      "Track privacy-first outbound clicks, gather peer feedback, and get discovered across Africa.",
  },
] as const;

const CAPABILITIES = [
  {
    title: "Curated Product Discovery",
    description:
      "Filter Nigerian-built software by category, pricing model, platform, and verification status.",
    icon: Compass,
  },
  {
    title: "Launchpad & Upvotes",
    description:
      "Time-boxed launch threads where early adopters surface standout releases and discuss craft.",
    icon: Rocket,
  },
  {
    title: "Verified Founder Profiles",
    description:
      "Dedicated maker pages linking your shipped products, bio, and ecosystem roots.",
    icon: UserCheck,
  },
  {
    title: "Outbound Click Analytics",
    description:
      "Privacy-first telemetry showing product page views and outbound website visits in your dashboard.",
    icon: BarChart3,
  },
  {
    title: "Structured Peer Feedback",
    description:
      "Actionable reviews and threaded launch comments from fellow Nigerian engineers and operators.",
    icon: MessageSquare,
  },
  {
    title: "Moderation & Trust",
    description:
      "Every submission is reviewed for quality and authentic Nigerian ecosystem connection.",
    icon: ShieldCheck,
  },
] as const;

export function LandingSections({
  overview,
  featuredPlacements = [],
}: LandingSectionsProps) {
  const previewProducts = (
    overview.trending.length > 0 ? overview.trending : overview.launching
  ).slice(0, 4);

  return (
    <>
      {/* Category Ecosystem Strip */}
      <section
        id="categories"
        aria-label="Product categories"
        className="border-b border-border-subtle bg-surface py-3"
      >
        <div className="mx-auto flex max-w-6xl items-center gap-2.5 sm:gap-3 overflow-x-auto px-4 sm:px-6">
          <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Verticals
          </span>
          <span className="h-4 w-px shrink-0 bg-border-subtle" aria-hidden="true" />
          {overview.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="shrink-0 rounded-full border border-border-subtle bg-canvas px-3.5 py-1.5 sm:py-1 text-xs font-medium text-ink-muted hover:border-emerald-deep/40 hover:bg-emerald-soft/60 hover:text-emerald-deep transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Bento Grid — Mission & Ecosystem Proof */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            <Layers className="h-3.5 w-3.5 text-emerald-deep" aria-hidden="true" />
            Why NaijaDirectory
          </span>

          <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl leading-tight">
            Built for builders shipping faster &amp; discovered globally
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Mission Card */}
          <div className="lg:col-span-5 rounded-2xl border border-emerald-border bg-emerald-soft p-5 sm:p-6 text-ink flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center rounded-full border border-emerald-border bg-surface px-3 py-0.5 text-[11px] font-semibold text-emerald-deep">
                Our Mission
              </span>
              <h3 className="mt-4 font-display text-xl font-bold leading-snug text-ink">
                A dedicated home for Nigerian software—without the global noise.
              </h3>
              <p className="mt-2.5 text-sm text-ink-muted leading-relaxed">
                Great products built in Lagos, Abuja, Port Harcourt, and the
                diaspora often get buried in generic feeds. NaijaDirectory gives
                builders a verified, community-powered stage to launch, get
                tested, and reach early customers.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-emerald-border flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/auth/sign-up"
                className="group inline-flex items-center gap-2 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
              >
                <span>Join as a Founder</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/about"
                className="text-xs font-medium text-emerald-deep hover:underline"
              >
                Read more →
              </Link>
            </div>
          </div>

          {/* 2x2 Bento Stat & Proof Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 min-[360px]:grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 flex flex-col justify-between">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Zero Barrier
              </span>
              <div className="mt-3 sm:mt-4">
                <p className="font-display text-2xl sm:text-3xl font-bold text-ink">
                  100%
                </p>
                <p className="mt-1 text-xs sm:text-sm font-semibold text-ink">
                  Free Standard Listings
                </p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  Submit your SaaS, developer API, or mobile app with no
                  upfront listing fee.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-border bg-emerald-soft/60 p-4 sm:p-5 flex flex-col justify-between">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-emerald-deep">
                Coverage
              </span>
              <div className="mt-3 sm:mt-4">
                <p className="font-display text-2xl sm:text-3xl font-bold text-emerald-deep">
                  {overview.categories.length}+
                </p>
                <p className="mt-1 text-xs sm:text-sm font-semibold text-ink">
                  Core Tech Verticals
                </p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  Fintech, DevTools, AI, EdTech, HealthTech, PropTech, Commerce
                  &amp; Ops.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 flex flex-col justify-between">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Authenticity
              </span>
              <div className="mt-3 sm:mt-4">
                <p className="font-display text-2xl sm:text-3xl font-bold text-ink">
                  Verified
                </p>
                <p className="mt-1 text-xs sm:text-sm font-semibold text-ink">
                  Nigerian Connection Badges
                </p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  Clear attribution for Nigerian-founded, Nigerian-built, and
                  diaspora teams.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 flex flex-col justify-between">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Community Signal
              </span>
              <div className="mt-3 sm:mt-4">
                <p className="font-display text-2xl sm:text-3xl font-bold text-emerald-deep">
                  Daily
                </p>
                <p className="mt-1 text-xs sm:text-sm font-semibold text-ink">
                  Launches &amp; Upvotes
                </p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  Real-time upvotes, founder Q&amp;A threads, and structured
                  product feedback.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works — 4 Process Cards */}
      <section
        id="how-it-works"
        className="border-y border-border-subtle bg-surface py-8 sm:py-12"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center rounded-full border border-border-subtle bg-canvas px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-deep">
                How it works
              </span>
              <h2 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                From signup to launch in four steps
              </h2>
            </div>
            <Link
              href="/auth/sign-up"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-deep hover:underline"
            >
              Start your submission
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
            {PROCESS_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-border-subtle bg-canvas p-4 sm:p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-emerald-deep">
                    {item.step}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-emerald-deep"
                  />
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-ink">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section id="capabilities" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center rounded-full border border-emerald-border bg-emerald-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-deep">
                Inside the Application
              </span>
              <h2 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Everything you need once you sign in
              </h2>
            </div>

            <Link
              href="/auth/sign-in"
              className="group inline-flex w-full sm:w-fit items-center justify-center gap-2 rounded-full bg-emerald-deep px-4 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
            >
              <span>Sign in to Workspace</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-xl border border-border-subtle bg-canvas p-4 hover:border-emerald-deep/30 transition-colors"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-soft border border-emerald-border text-emerald-deep">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 font-display text-sm font-bold text-ink">
                    {cap.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                    {cap.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Weekly Spotlight & Featured Placements */}
      {featuredPlacements.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Spotlights &amp; Featured
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Editor-highlighted Nigerian software and weekly spotlights.
              </p>
            </div>
            <Link
              href="/explore?sort=featured"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-deep hover:underline"
            >
              Explore featured
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {featuredPlacements.map((placement) => (
              <Link
                key={placement.id}
                href={`/products/${placement.product.slug}`}
                className="group flex items-start justify-between gap-4 rounded-2xl border border-emerald-border bg-emerald-soft/60 p-4 hover:border-emerald-deep/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <ProductLogo
                    src={placement.product.logo_url}
                    name={placement.product.name}
                    size="md"
                    rounded="xl"
                    className="h-10 w-10"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge variant="emerald">
                        {PLACEMENT_LABELS[placement.placement_type]}
                      </Badge>
                      {placement.title && (
                        <span className="text-[11px] font-semibold text-ink truncate">
                          {placement.title}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-display text-sm font-bold text-ink group-hover:text-emerald-deep transition-colors">
                        {placement.product.name}
                      </p>
                      {placement.product.verification_status === "verified" && (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-emerald-deep"
                          aria-label="Verified"
                        />
                      )}
                    </div>
                    <p className="truncate text-xs text-ink-muted">
                      {placement.note ?? placement.product.tagline}
                    </p>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-emerald-border bg-surface px-3 py-1 font-mono text-xs font-semibold text-ink">
                  <ChevronUp
                    className="h-3.5 w-3.5 text-emerald-deep"
                    aria-hidden="true"
                  />
                  {placement.product.vote_count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Live Products Preview Strip */}
      {previewProducts.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                Trending in the Directory
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                A live look at Nigerian-built products already gaining traction.
              </p>
            </div>
            <Link
              href="/auth/sign-in"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-deep hover:underline"
            >
              Sign in to upvote &amp; explore all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {previewProducts.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group flex items-center justify-between gap-3 sm:gap-4 rounded-2xl border border-border-subtle bg-surface p-3.5 sm:p-4 hover:border-emerald-deep/35 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ProductLogo
                    src={product.logo_url}
                    name={product.name}
                    size="md"
                    rounded="xl"
                    className="h-10 w-10"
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

                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-border-subtle bg-canvas px-3 py-1 font-mono text-xs font-semibold text-ink">
                  <ChevronUp
                    className="h-3.5 w-3.5 text-emerald-deep"
                    aria-hidden="true"
                  />
                  {product.vote_count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Final Conversion Banner */}
      <section className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
        <div className="rounded-2xl border border-emerald-border bg-emerald-soft px-4 py-7 text-center sm:px-8 sm:py-10">
          <h2 className="mx-auto max-w-2xl font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Ready to put your Nigerian product on the map?
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-ink-muted sm:text-base">
            Create your free account or sign in to submit your listing, launch
            with the community, and access your founder dashboard.
          </p>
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
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface-muted transition-colors"
            >
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
