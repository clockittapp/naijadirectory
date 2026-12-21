import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getActiveCategories } from "@/modules/products/queries";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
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
      "Software and digital product categories on NaijaDirectory.",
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
          Product Categories
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Explore Nigerian software and digital products across fintech,
          developer tools, AI, edtech, healthtech, and more.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link key={cat.id} href={`/categories/${cat.slug}`} className="group">
              <Card className="h-full p-5 transition-all group-hover:border-emerald-deep/40 group-hover:shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-ink group-hover:text-emerald-deep transition-colors">
                    {cat.name}
                  </h2>
                  <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-emerald-deep transition-transform group-hover:translate-x-0.5" />
                </div>
                {cat.description && (
                  <p className="mt-2 text-xs text-ink-muted leading-relaxed">
                    {cat.description}
                  </p>
                )}
              </Card>
            </Link>
          ))}
        </div>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
