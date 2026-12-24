import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getActiveCategories } from "@/modules/products/queries";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  buildItemListJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Product Categories",
  description:
    "Browse Nigerian-built SaaS and digital products organized by industry and software category.",
  path: "/categories",
});

export default async function CategoriesPage() {
  const [session, categories] = await Promise.all([
    getCurrentSession(),
    getActiveCategories(),
  ]);

  const structuredData = buildItemListJsonLd({
    name: "Nigerian Digital Product Categories",
    description:
      "Software and digital product categories on NaijaLaunches.",
    path: "/categories",
    items: categories.map((cat) => ({
      name: cat.name,
      path: `/categories/${cat.slug}`,
      description: cat.description ?? undefined,
    })),
  });

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <SiteHeader session={session} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 focus:outline-none"
      >
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
          Product Categories
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Explore Nigerian software and digital products across fintech,
          developer tools, AI, edtech, healthtech, and more.
        </p>

        <nav
          aria-label="Product categories"
          className="mt-6 divide-y divide-border-subtle border-y border-border-subtle"
        >
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="group flex items-center justify-between gap-4 py-3.5 transition-colors"
            >
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-ink group-hover:text-emerald-deep transition-colors">
                  {cat.name}
                </h2>
                {cat.description && (
                  <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">
                    {cat.description}
                  </p>
                )}
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-ink-muted group-hover:text-emerald-deep transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ))}
        </nav>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
