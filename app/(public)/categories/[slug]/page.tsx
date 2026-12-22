import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import {
  getUserOwnedProductIds,
  getUserVotedProductIds,
} from "@/modules/community/service";
import {
  getActiveCategories,
  searchDirectoryProducts,
} from "@/modules/products/queries";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { ProductCard } from "@/components/products/product-card";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

interface CategoryDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CategoryDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getActiveCategories();
  const category = categories.find((c) => c.slug === slug);

  if (!category) {
    return {
      title: "Category Not Found",
      robots: { index: false, follow: false },
    };
  }

  return buildPageMetadata({
    title: `${category.name} — Nigerian Digital Products`,
    description:
      category.description ??
      `Discover Nigerian-built SaaS and digital products in ${category.name}.`,
    path: `/categories/${category.slug}`,
  });
}

export default async function CategoryDetailPage({
  params,
}: CategoryDetailPageProps) {
  const { slug } = await params;
  const [session, categories, results] = await Promise.all([
    getCurrentSession(),
    getActiveCategories(),
    searchDirectoryProducts({ category: slug, sort: "trending", pageSize: 24 }),
  ]);

  const category = categories.find((c) => c.slug === slug);
  if (!category) {
    notFound();
  }

  const [votedIds, ownedIds] = await Promise.all([
    getUserVotedProductIds(session?.userId),
    getUserOwnedProductIds(session?.userId),
  ]);

  const structuredData = [
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Categories", path: "/categories" },
      { name: category.name, path: `/categories/${category.slug}` },
    ]),
    buildItemListJsonLd({
      name: `${category.name} — Nigerian Digital Products`,
      description: category.description ?? undefined,
      path: `/categories/${category.slug}`,
      items: results.items.map((p) => ({
        name: p.name,
        path: `/products/${p.slug}`,
        description: p.tagline,
      })),
    }),
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <SiteHeader session={session} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/categories"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Categories
        </Link>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
          {category.name}
        </h1>
        {category.description && (
          <p className="mt-1.5 text-sm text-ink-muted max-w-2xl">
            {category.description}
          </p>
        )}

        {results.items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border-subtle bg-surface p-10 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No products listed in {category.name} yet
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Know a Nigerian digital product in this category? Submit it for
              free.
            </p>
            <Link
              href="/dashboard/products/new"
              className="mt-5 inline-flex rounded-xl bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest"
            >
              Submit a Product
            </Link>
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
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
