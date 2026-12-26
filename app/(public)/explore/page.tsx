import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentSession } from "@/modules/authentication/service";
import {
  getUserOwnedProductIds,
  getUserVotedProductIds,
} from "@/modules/community/service";
import {
  getActiveCategories,
  searchDirectoryProducts,
} from "@/modules/products/queries";
import type { DirectorySortView } from "@/modules/products/types";
import type { PricingModel } from "@/types/domain";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { ExploreFilterBar } from "@/components/products/explore-filter-bar";
import { ProductCard } from "@/components/products/product-card";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { buildBreadcrumbJsonLd, buildPageMetadata, serializeJsonLd } from "@/lib/seo";

interface ExplorePageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    pricing?: string;
    platform?: string;
    sort?: string;
    page?: string;
  }>;
}

export async function generateMetadata({
  searchParams,
}: ExplorePageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = params.q?.trim();
  const hasFacetFilters = Boolean(
    query ||
      (params.category && params.category !== "all") ||
      params.pricing ||
      params.platform ||
      (params.sort && params.sort !== "trending") ||
      (params.page && Number(params.page) > 1)
  );

  const title = query
    ? `Search: ${query} — Explore Nigerian Digital Products`
    : "Explore Nigerian Digital Products";

  const base = buildPageMetadata({
    title,
    description:
      "Search and filter Nigerian-built SaaS platforms, mobile apps, APIs, fintech, and AI tools.",
    path: "/explore",
  });

  if (hasFacetFilters) {
    return {
      ...base,
      robots: {
        index: false,
        follow: true,
        googleBot: {
          index: false,
          follow: true,
        },
      },
    };
  }

  return base;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  const page = Math.max(Number(params.page ?? "1") || 1, 1);
  const sort = (params.sort as DirectorySortView) || "trending";

  const [session, categories, results] = await Promise.all([
    getCurrentSession(),
    getActiveCategories(),
    searchDirectoryProducts({
      q: params.q,
      category: params.category,
      pricing: (params.pricing as PricingModel) || undefined,
      platform: params.platform,
      sort,
      page,
      pageSize: 12,
    }),
  ]);

  const [votedIds, ownedIds] = await Promise.all([
    getUserVotedProductIds(session?.userId),
    getUserOwnedProductIds(session?.userId),
  ]);

  const isPreview = results.source === "dev_preview";

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Explore", path: "/explore" },
  ]);

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <SiteHeader session={session} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 focus:outline-none"
      >
        <Breadcrumbs
          items={[{ name: "Home", path: "/" }, { name: "Explore" }]}
          className="mb-4"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                Explore Directory
              </h1>
              {isPreview && <Badge variant="default">Dev Preview</Badge>}
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              {results.total} qualifying Nigerian digital{" "}
              {results.total === 1 ? "product" : "products"} found.
            </p>
          </div>
        </div>

        <Suspense fallback={<div className="h-24 rounded-2xl bg-surface-muted animate-pulse" />}>
          <ExploreFilterBar
            categories={categories}
            initialQuery={params.q ?? ""}
            initialCategory={params.category ?? "all"}
            initialPricing={params.pricing ?? ""}
            initialPlatform={params.platform ?? ""}
            initialSort={sort}
          />
        </Suspense>

        {results.items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border-subtle bg-surface p-10 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No matching products found
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Try clearing a filter or searching with broader keywords.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/explore"
                className="rounded-xl bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
              >
                Reset filters
              </Link>
              <Link
                href="/dashboard/products/new"
                className="rounded-xl border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
              >
                Submit a Product
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {results.items.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                initialVoted={votedIds.has(product.id)}
                isOwner={ownedIds.has(product.id)}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {results.totalPages > 1 && (
          <nav
            aria-label="Pagination"
            className="mt-8 flex items-center justify-center gap-2"
          >
            {results.page > 1 && (
              <Link
                href={`/explore?${new URLSearchParams({
                  ...(params.q ? { q: params.q } : {}),
                  ...(params.category ? { category: params.category } : {}),
                  ...(params.pricing ? { pricing: params.pricing } : {}),
                  ...(params.platform ? { platform: params.platform } : {}),
                  sort,
                  page: String(results.page - 1),
                }).toString()}`}
                className="rounded-xl border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
              >
                Previous
              </Link>
            )}
            <span className="px-3 text-xs font-medium text-ink-muted">
              Page {results.page} of {results.totalPages}
            </span>
            {results.page < results.totalPages && (
              <Link
                href={`/explore?${new URLSearchParams({
                  ...(params.q ? { q: params.q } : {}),
                  ...(params.category ? { category: params.category } : {}),
                  ...(params.pricing ? { pricing: params.pricing } : {}),
                  ...(params.platform ? { platform: params.platform } : {}),
                  sort,
                  page: String(results.page + 1),
                }).toString()}`}
                className="rounded-xl border border-border-subtle bg-surface px-4 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
              >
                Next
              </Link>
            )}
          </nav>
        )}
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
