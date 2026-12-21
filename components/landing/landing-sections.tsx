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
  Sparkles,
  UserCheck,
  Zap,
} from "lucide-react";
import type { DirectoryOverview } from "@/modules/products/types";

interface LandingSectionsProps {
  overview: DirectoryOverview;
}

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Register",
    description:
      "Create your free account with Google or email in seconds to unlock the builder workspace.",
    tilt: "lg:-rotate-2",
  },
  {
    step: "02",
    title: "Submit",
    description:
      "Add your SaaS, API, or mobile app with clear Nigerian founder or builder verification.",
    tilt: "lg:rotate-1 lg:translate-y-3",
  },
  {
    step: "03",
    title: "Launch",
    description:
      "Go live on the daily launchpad, collect community upvotes, and host founder Q&A threads.",
    tilt: "lg:-rotate-1",
  },
  {
    step: "04",
    title: "Grow",
    description:
      "Track privacy-first outbound clicks, gather peer feedback, and get discovered across Africa.",
    tilt: "lg:rotate-2 lg:translate-y-3",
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

export function LandingSections({ overview }: LandingSectionsProps) {
  const previewProducts = (
    overview.trending.length > 0 ? overview.trending : overview.launching
  ).slice(0, 4);

  return (
    <>
      {/* Category Ecosystem Strip */}
      <section
        id="categories"
        aria-label="Product categories"
        className="border-b border-border-subtle bg-surface py-5"
      >
        <div className="mx-auto flex max-w-6xl items-center gap-3 overflow-x-auto px-4 sm:px-6">
          <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Verticals
          </span>
          <span className="h-4 w-px shrink-0 bg-border-subtle" aria-hidden="true" />
          {overview.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="shrink-0 rounded-full border border-border-subtle bg-canvas px-4 py-1.5 text-xs font-medium text-ink-muted hover:border-emerald-deep/40 hover:bg-emerald-soft/60 hover:text-emerald-deep transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Asymmetric Bento Grid — Mission & Ecosystem Proof (Images 2 & 5) */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            <Layers className="h-3.5 w-3.5 text-emerald-deep" aria-hidden="true" />
            Why NaijaDirectory
          </span>

          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl leading-tight">
            Built for builders{" "}
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-soft text-emerald-deep align-middle border border-emerald-border">
              <Zap className="h-4 w-4" aria-hidden="true" />
            </span>{" "}
            shipping faster &amp;{" "}
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-obsidian text-[#00B140] align-middle">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>{" "}
            discovered globally
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Tall Dark-Wave Mission Card */}
          <div className="dark-wave-surface lg:col-span-5 rounded-[28px] p-7 sm:p-8 text-white flex flex-col justify-between shadow-[0_18px_45px_rgba(13,17,14,0.16)]">
            <div>
              <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/90">
                Our Mission
              </span>
              <h3 className="mt-5 font-display text-2xl font-bold leading-snug text-white">
                A dedicated home for Nigerian software—without the global noise.
              </h3>
              <p className="mt-3 text-sm text-white/75 leading-relaxed">
                Great products built in Lagos, Abuja, Port Harcourt, and the
                diaspora often get buried in generic feeds. NaijaDirectory gives
                builders a verified, community-powered stage to launch, get
                tested, and reach early customers.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between gap-3">
              <Link
                href="/auth/sign-up"
                className="group inline-flex items-center gap-2.5 rounded-full bg-white pl-5 pr-2 py-2 text-xs font-bold text-obsidian hover:bg-emerald-soft transition-colors"
              >
                <span>Join as a Founder</span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-obsidian text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
              <Link
                href="/about"
                className="text-xs font-medium text-white/70 hover:text-white transition-colors"
              >
                Read more →
              </Link>
            </div>
          </div>

          {/* 2x2 Bento Stat & Proof Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[24px] border border-border-subtle bg-surface p-6 shadow-xs flex flex-col justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Zero Barrier
              </span>
              <div className="mt-6">
                <p className="font-display text-4xl font-extrabold text-ink">
                  100%
                </p>
                <p className="mt-1.5 text-sm font-semibold text-ink">
                  Free Standard Listings
                </p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  Submit your SaaS, developer API, or mobile app with no
                  upfront listing fee.
                </p>
              </div>
            </div>

            <div className="rounded-[24px] border border-emerald-border bg-emerald-soft p-6 flex flex-col justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-deep">
                Coverage
              </span>
              <div className="mt-6">
                <p className="font-display text-4xl font-extrabold text-emerald-deep">
                  {overview.categories.length}+
                </p>
                <p className="mt-1.5 text-sm font-semibold text-ink">
                  Core Tech Verticals
                </p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  Fintech, DevTools, AI, EdTech, HealthTech, PropTech, Commerce
                  &amp; Ops.
                </p>
              </div>
            </div>

            <div className="rounded-[24px] border border-border-subtle bg-surface p-6 shadow-xs flex flex-col justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Authenticity
              </span>
              <div className="mt-6">
                <p className="font-display text-4xl font-extrabold text-ink">
                  Verified
                </p>
                <p className="mt-1.5 text-sm font-semibold text-ink">
                  Nigerian Connection Badges
                </p>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  Clear attribution for Nigerian-founded, Nigerian-built, and
                  diaspora teams.
                </p>
              </div>
            </div>

            <div className="rounded-[24px] border border-border-subtle bg-surface p-6 shadow-xs flex flex-col justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Community Signal
              </span>
              <div className="mt-6">
                <p className="font-display text-4xl font-extrabold text-[#00B140]">
                  Daily
                </p>
                <p className="mt-1.5 text-sm font-semibold text-ink">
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

      {/* How It Works — 4 Staggered Process Cards (Inspired by Image 6) */}
      <section
        id="how-it-works"
        className="border-y border-border-subtle bg-surface py-16 sm:py-24 overflow-hidden"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center rounded-full border border-border-subtle bg-canvas px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-deep">
                How it works
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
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

          <div className="relative mt-12">
            {/* Curved dashed connector line on desktop */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1100 120"
              fill="none"
              className="pointer-events-none absolute inset-x-0 top-12 hidden w-full lg:block"
            >
              <path
                d="M 80 60 Q 260 5, 420 65 T 760 55 T 1020 65"
                stroke="#C4E2D0"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
            </svg>

            <div className="relative grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PROCESS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className={`rounded-3xl border border-border-subtle bg-canvas p-6 shadow-[0_12px_30px_rgba(13,17,14,0.05)] transition-transform duration-300 hover:rotate-0 hover:translate-y-0 ${item.tilt}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-emerald-deep">
                      {item.step}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full bg-obsidian ring-4 ring-emerald-soft"
                    />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs text-ink-muted leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Dark Obsidian Capabilities Grid (Inspired by Image 6 & 3) */}
      <section id="capabilities" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="relative overflow-hidden rounded-[32px] bg-obsidian dark-grid-bg p-6 sm:p-10 lg:p-12 text-white shadow-[0_24px_60px_rgba(13,17,14,0.22)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(0,177,64,0.22)_0%,transparent_70%)] blur-2xl"
          />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#00B140]">
                Inside the Application
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Everything you need once you sign in
              </h2>
            </div>

            <Link
              href="/auth/sign-in"
              className="group inline-flex w-fit items-center gap-2.5 rounded-full bg-white pl-5 pr-2 py-2 text-xs font-bold text-obsidian hover:bg-emerald-soft transition-colors"
            >
              <span>Sign in to Workspace</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-obsidian text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>

          <div className="relative mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-2xl border border-white/10 bg-obsidian-soft/90 p-6 hover:border-[#00B140]/50 transition-colors"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-deep/40 border border-[#00B140]/30 text-[#00B140]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-white">
                    {cap.title}
                  </h3>
                  <p className="mt-2 text-xs text-white/65 leading-relaxed">
                    {cap.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Products Preview Strip */}
      {previewProducts.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {previewProducts.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-surface p-4 shadow-xs hover:border-emerald-deep/40 transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-obsidian text-sm font-bold text-white group-hover:bg-emerald-deep transition-colors">
                    {product.name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate font-display text-sm font-bold text-ink group-hover:text-emerald-deep transition-colors">
                        {product.name}
                      </p>
                      {product.verification_status === "verified" && (
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-[#00B140]"
                          aria-label="Verified"
                        />
                      )}
                    </div>
                    <p className="truncate text-xs text-ink-muted">
                      {product.tagline}
                    </p>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-border-subtle bg-canvas px-3 py-1.5 font-mono text-xs font-bold text-ink">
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
        <div className="dark-wave-surface rounded-[32px] px-6 py-12 text-center text-white sm:px-12 sm:py-16 shadow-[0_20px_50px_rgba(13,17,14,0.18)]">
          <h2 className="mx-auto max-w-2xl font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Ready to put your Nigerian product on the map?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/75 sm:text-base">
            Create your free account or sign in to submit your listing, launch
            with the community, and access your founder dashboard.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/auth/sign-up"
              className="group inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full bg-[#00B140] pl-6 pr-2 py-2.5 text-sm font-bold text-white hover:bg-emerald-forest transition-colors"
            >
              <span>Create Free Account</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-obsidian text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
            <Link
              href="/auth/sign-in"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
