import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronUp,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { DirectoryOverview } from "@/modules/products/types";
import type { LaunchSummary } from "@/modules/launches/service";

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

      <div className="relative mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-24">
        {/* Status Pill */}
        <div className="flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-border bg-emerald-soft/90 px-3.5 py-1.5 text-xs font-semibold text-emerald-deep shadow-xs">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#00B140] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#00B140]" />
            </span>
            <span>Live Ecosystem • Nigerian Digital Products</span>
          </div>
        </div>

        {/* High-Contrast Editorial Headline */}
        <div className="mx-auto mt-6 max-w-3xl text-center">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-6xl sm:leading-[1.06]">
            Discover, Launch &amp;{" "}
            <span className="relative inline-block">
              <span className="relative z-10 text-emerald-deep">
                Back Nigerian Tech.
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-1.5 h-3 bg-[#00B140]/15 -rotate-1 rounded-sm"
              />
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base text-ink-muted sm:text-lg leading-relaxed">
            The dedicated directory and launchpad for Nigerian-built SaaS,
            fintech APIs, AI tools, and mobile apps. Sign in or register to
            submit your product, upvote launches, and enter the workspace.
          </p>

          {/* Primary Auth-to-App CTAs */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/auth/sign-up"
              className="group inline-flex w-full sm:w-auto items-center justify-center gap-3 rounded-full bg-obsidian pl-6 pr-2 py-2.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(13,17,14,0.18)] hover:bg-emerald-deep transition-all"
            >
              <span>Create Free Account</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#00B140] text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/auth/sign-in"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface px-6 py-3 text-sm font-semibold text-ink shadow-xs hover:border-emerald-deep/40 hover:bg-surface-muted transition-all"
            >
              <span>Sign In to App</span>
              <ArrowRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
            </Link>
          </div>

          <p className="mt-4 text-xs text-ink-muted">
            Standard listings are 100% free ·{" "}
            <Link
              href="/explore"
              className="font-semibold text-emerald-deep hover:underline"
            >
              Preview public directory →
            </Link>
          </p>
        </div>

        {/* 3D Fanned Showcase + Spatial Callout Pins (Synthesizing Images 1, 2, 3, 4, 5) */}
        <div className="relative mx-auto mt-14 max-w-5xl">
          {/* Spatial Callout Pin — Top Left (Desktop) */}
          <div className="hidden lg:flex items-center gap-2.5 absolute -left-4 top-8 z-20 rounded-2xl border border-border-subtle bg-surface/95 backdrop-blur-md px-3.5 py-2.5 shadow-[0_10px_28px_rgba(13,17,14,0.08)]">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep">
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
            <span
              aria-hidden="true"
              className="ml-1 h-2 w-2 rounded-full bg-[#00B140] ring-4 ring-[#00B140]/20"
            />
          </div>

          {/* Spatial Callout Pin — Bottom Right (Desktop) */}
          <div className="hidden lg:flex items-center gap-2.5 absolute -right-4 bottom-8 z-20 rounded-2xl border border-border-subtle bg-surface/95 backdrop-blur-md px-3.5 py-2.5 shadow-[0_10px_28px_rgba(13,17,14,0.08)]">
            <span
              aria-hidden="true"
              className="mr-1 h-2 w-2 rounded-full bg-[#00B140] ring-4 ring-[#00B140]/20"
            />
            <div>
              <p className="text-[11px] font-bold text-ink">
                Zero-Fee Discovery
              </p>
              <p className="text-[10px] text-ink-muted">
                Free to submit &amp; launch today
              </p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-obsidian text-white">
              <Sparkles className="h-4 w-4 text-[#00B140]" aria-hidden="true" />
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
            {/* Left Tilted Satellite Card — Live Launch Thread */}
            <div className="hidden md:block md:col-span-3 md:-rotate-3 transition-transform duration-300 hover:rotate-0">
              <div className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-[0_14px_34px_rgba(13,17,14,0.07)]">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-soft px-2.5 py-1 text-[10px] font-semibold text-emerald-deep">
                    Launch Thread
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-obsidian px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    <ChevronUp className="h-3 w-3 text-[#00B140]" aria-hidden="true" />
                    {topLaunch?.vote_count ?? 42}
                  </span>
                </div>
                <p className="mt-3 font-display text-sm font-bold text-ink line-clamp-2">
                  {topLaunch?.title ??
                    "Introducing seamless Naira & USD API settlements"}
                </p>
                <p className="mt-1.5 text-xs text-ink-muted line-clamp-2">
                  {topLaunch?.product.name ?? "Paystack"} ·{" "}
                  {topLaunch?.product.category_name ?? "Fintech & Payments"}
                </p>
                <div className="mt-4 flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-deep" aria-hidden="true" />
                  <span>Join founder Q&amp;A</span>
                </div>
              </div>
            </div>

            {/* Centerpiece Dark-Wave App Window */}
            <div className="md:col-span-6 relative z-10">
              <div className="dark-wave-surface rounded-[28px] border border-white/10 p-5 sm:p-6 text-white shadow-[0_24px_60px_rgba(13,17,14,0.22)]">
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#00B140]" />
                    <span className="text-xs font-semibold text-white/90">
                      NaijaDirectory App
                    </span>
                  </div>
                  <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-white/75">
                    Live Feed
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {spotlightProducts.map((product, index) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.slug}`}
                      className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 hover:bg-white/[0.08] hover:border-[#00B140]/50 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-deep text-sm font-bold text-white border border-white/10">
                          {product.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-display text-sm font-bold text-white group-hover:text-[#00B140] transition-colors">
                              {product.name}
                            </p>
                            {product.verification_status === "verified" && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 shrink-0 text-[#00B140]"
                                aria-label="Verified"
                              />
                            )}
                          </div>
                          <p className="truncate text-xs text-white/65">
                            {product.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-obsidian px-2.5 py-1 font-mono text-xs font-bold text-white">
                          <ChevronUp
                            className="h-3.5 w-3.5 text-[#00B140]"
                            aria-hidden="true"
                          />
                          {product.vote_count}
                        </span>
                        <span className="text-[10px] text-white/50">
                          #{index + 1} Today
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between pt-2 text-[11px] text-white/70">
                  <span>Sign in to upvote &amp; submit products</span>
                  <Link
                    href="/auth/sign-up"
                    className="inline-flex items-center gap-1 font-semibold text-[#00B140] hover:underline"
                  >
                    Enter workspace
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Tilted Satellite Card — Founder Analytics */}
            <div className="hidden md:block md:col-span-3 md:rotate-3 transition-transform duration-300 hover:rotate-0">
              <div className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-[0_14px_34px_rgba(13,17,14,0.07)]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-ink-muted">
                    Founder Insights
                  </span>
                  <TrendingUp className="h-4 w-4 text-[#00B140]" aria-hidden="true" />
                </div>
                <p className="mt-2 font-display text-2xl font-extrabold text-ink">
                  +148%
                </p>
                <p className="text-[11px] text-ink-muted">
                  Outbound discovery clicks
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
        </div>
      </div>
    </section>
  );
}
