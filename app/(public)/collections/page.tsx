import type { Metadata } from "next";
import { FolderHeart } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getPublicCollections } from "@/modules/community/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Curated Collections",
  description:
    "Explore curated public collections of Nigerian SaaS products and developer tools.",
  path: "/collections",
});

export default async function CollectionsPage() {
  const [session, collections] = await Promise.all([
    getCurrentSession(),
    getPublicCollections(),
  ]);

  const isPreview = collections[0]?.source === "dev_preview";

  const structuredData = [
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Collections", path: "/collections" },
    ]),
    ...(collections.length > 0
      ? [
          buildItemListJsonLd({
            name: "Curated Nigerian Software Collections",
            description:
              "Public lists of Nigerian digital products curated by editors and community members.",
            path: "/collections",
            items: collections.map((c) => ({
              name: c.name,
              path: "/collections",
              description: c.description ?? undefined,
            })),
          }),
        ]
      : []),
  ];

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
        <Breadcrumbs
          items={[{ name: "Home", path: "/" }, { name: "Collections" }]}
          className="mb-4"
        />
        <div className="flex items-center gap-2">
          <FolderHeart className="h-6 w-6 text-emerald-deep" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Curated Collections
          </h1>
          {isPreview && <Badge variant="default">Dev Preview</Badge>}
        </div>
        <p className="mt-1.5 text-sm text-ink-muted">
          Public lists of Nigerian digital products curated by editors and
          community members.
        </p>

        <div className="mt-6 divide-y divide-border-subtle border-y border-border-subtle">
          {collections.map((collection) => (
            <div
              key={collection.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-ink">
                    {collection.name}
                  </h2>
                  <span className="font-mono text-[11px] text-ink-muted">
                    by @{collection.owner_username}
                  </span>
                </div>
                {collection.description && (
                  <p className="mt-0.5 text-xs text-ink-muted leading-relaxed">
                    {collection.description}
                  </p>
                )}
              </div>
              <Badge variant="emerald" className="w-fit shrink-0">
                {collection.product_count} products
              </Badge>
            </div>
          ))}
        </div>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
