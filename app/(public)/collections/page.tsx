import type { Metadata } from "next";
import { FolderHeart } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getPublicCollections } from "@/modules/community/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buildPageMetadata } from "@/lib/seo";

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

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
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

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <Card key={collection.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-ink">
                    {collection.name}
                  </h2>
                  <Badge variant="emerald">
                    {collection.product_count} products
                  </Badge>
                </div>
                {collection.description && (
                  <p className="mt-2 text-xs text-ink-muted leading-relaxed">
                    {collection.description}
                  </p>
                )}
              </div>
              <p className="mt-4 font-mono text-[11px] text-ink-muted">
                Curated by @{collection.owner_username}
              </p>
            </Card>
          ))}
        </div>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
