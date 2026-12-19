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
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Badge } from "@/components/ui/badge";
import { ProductCard } from "@/components/products/product-card";
import type { ProductSummary } from "@/types/domain";

const CATEGORY_PILLS = [
  { name: "All Products", slug: "all", active: true },
  { name: "Fintech", slug: "fintech", active: false },
  { name: "Developer Tools", slug: "developer-tools", active: false },
  { name: "AI & Automation", slug: "ai-automation", active: false },
  { name: "EdTech", slug: "edtech", active: false },
  { name: "HealthTech", slug: "healthtech", active: false },
  { name: "PropTech", slug: "proptech", active: false },
  { name: "Commerce", slug: "commerce", active: false },
];

// Clearly labelled development preview items for Phase 1 visual verification
const DEV_PREVIEW_PRODUCTS: ProductSummary[] = [
  {
    id: "preview-1",
    name: "Paystack",
    slug: "paystack",
    tagline:
      "Modern online and offline payments infrastructure for African businesses.",
    website_url: "https://paystack.com",
    logo_url: null,
    category_name: "Fintech",
    category_slug: "fintech",
    pricing_model: "freemium",
    platforms: ["web", "api", "ios", "android"],
    availability_status: "live",
    nigerian_connection_type: "nigerian_founded",
    verification_status: "verified",
    publication_status: "published",
    is_featured: true,
    vote_count: 148,
    is_launching_now: false,
  },
  {
    id: "preview-2",
    name: "LodgeHere",
    slug: "lodgehere",
    tagline:
      "Verified student accommodation discovery and booking around Nigerian campuses.",
    website_url: "https://example.com",
    logo_url: null,
    category_name: "PropTech",
    category_slug: "proptech",
    pricing_model: "free",
    platforms: ["web", "mobile"],
    availability_status: "live",
    nigerian_connection_type: "nigerian_built",
    verification_status: "verified",
    publication_status: "published",
    is_featured: false,
    vote_count: 92,
    is_launching_now: true,
  },
  {
    id: "preview-3",
    name: "Mono Connect",
    slug: "mono",
    tagline:
      "Open banking APIs for financial data, direct debit, and identity verification.",
    website_url: "https://mono.co",
    logo_url: null,
    category_name: "Developer Tools",
    category_slug: "developer-tools",
    pricing_model: "freemium",
    platforms: ["api", "web"],
    availability_status: "live",
    nigerian_connection_type: "nigerian_founded",
    verification_status: "verified",
    publication_status: "published",
    is_featured: false,
    vote_count: 117,
    is_launching_now: false,
  },
  {
    id: "preview-4",
    name: "Bumpa",
    slug: "bumpa",
    tagline:
      "Commerce operating system for Nigerian SMEs to manage inventory, orders, and WhatsApp sales.",
    website_url: "https://getbumpa.com",
    logo_url: null,
    category_name: "Commerce",
    category_slug: "commerce",
    pricing_model: "freemium",
    platforms: ["ios", "android", "web"],
    availability_status: "live",
    nigerian_connection_type: "nigerian_founded",
    verification_status: "verified",
    publication_status: "published",
    is_featured: false,
    vote_count: 84,
    is_launching_now: true,
  },
];

export default async function HomePage() {
  const session = await getCurrentSession();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Search & Filter Bar (Inspired by Design 1 & 3) */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              placeholder="Search Nigerian SaaS, APIs, fintech, AI tools..."
              aria-label="Search Nigerian digital products"
              className="h-12 w-full rounded-2xl border border-border-subtle bg-surface pl-11 pr-4 text-sm text-ink placeholder:text-ink-muted/70 shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-deep"
            />
          </div>
          <Link
            href="/explore"
            aria-label="Filter products"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-deep text-citron shadow-xs hover:bg-emerald-forest transition-colors"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Link>
        </div>

        {/* Obsidian Spotlight Hero Banner (Synthesizing Design 1 + Design 2 atmospheric depth) */}
        <section className="mt-5 spotlight-mesh relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white shadow-sm">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-citron backdrop-blur-sm border border-white/10">
              <Sparkles className="h-3.5 w-3.5" />
              Built by Nigerian Founders · Free Forever to List
            </div>

            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight sm:text-4xl leading-tight">
              Discover, launch &amp; support Nigerian digital products.
            </h1>

            <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed">
              A trusted, searchable directory and launchpad for SaaS platforms,
              mobile apps, APIs, and software built by Nigerian teams at home
              and in the diaspora.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard/products/new"
                className="inline-flex items-center gap-2 rounded-xl bg-citron px-5 py-2.5 text-sm font-semibold text-ink hover:bg-citron-hover transition-colors"
              >
                <Plus className="h-4 w-4" />
                Submit Your Product Free
              </Link>
              <Link
                href="/launches"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition-colors border border-white/15"
              >
                Explore Launches
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Quick Action Tiles (Inspired by Design 1) */}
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
            href="/launches"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-surface p-4 text-center hover:border-emerald-deep/30 transition-colors"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1FAD4] text-[#3F590B]">
              <Rocket className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold text-ink">
              Today&apos;s Launches
            </span>
          </Link>

          <Link
            href="/dashboard/products/new"
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-surface p-4 text-center hover:border-emerald-deep/30 transition-colors"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E0F2FE] text-[#0369A1]">
              <BadgeCheck className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold text-ink">
              List Free SaaS
            </span>
          </Link>
        </section>

        {/* Category Pills (Inspired by Design 1 & 3) */}
        <section className="mt-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-bold text-ink">
              Discover by Category
            </h2>
            <Link
              href="/explore"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              See all &gt;
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {CATEGORY_PILLS.map((cat) => (
              <Link
                key={cat.slug}
                href={cat.slug === "all" ? "/explore" : `/categories/${cat.slug}`}
                className={
                  cat.active
                    ? "shrink-0 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white"
                    : "shrink-0 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink-muted hover:text-ink hover:border-emerald-deep/30 transition-colors"
                }
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Product Feed */}
        <section className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-ink">
                Trending Nigerian Products
              </h2>
              <Badge variant="default">Dev Preview</Badge>
            </div>
            <Link
              href="/explore"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              Explore full catalogue &gt;
            </Link>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {DEV_PREVIEW_PRODUCTS.map((product) => (
              <ProductCard key={product.id} product={product} isDemo />
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}

