import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ChevronUp, Plus, Rocket } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getPublicLaunches } from "@/modules/launches/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  buildItemListJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Product Launches",
  description:
    "Discover new Nigerian SaaS products and startups launching on NaijaDirectory.",
  path: "/launches",
});

export default async function LaunchesPage() {
  const [session, launches] = await Promise.all([
    getCurrentSession(),
    getPublicLaunches(),
  ]);

  const isPreview = launches[0]?.source === "dev_preview";

  const structuredData =
    launches.length > 0
      ? buildItemListJsonLd({
          name: "Nigerian Product Launches",
          description:
            "Active and recent launches of Nigerian digital products on NaijaDirectory.",
          path: "/launches",
          items: launches.map((l) => ({
            name: `${l.title} — ${l.product.name}`,
            path: `/launches/${l.slug}`,
            description: l.description.slice(0, 140),
          })),
        })
      : null;

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
      )}
      <SiteHeader session={session} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Rocket className="h-6 w-6 text-emerald-deep" />
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                Product Launches
              </h1>
              {isPreview && <Badge variant="default">Dev Preview</Badge>}
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Free, community-supported launches for Nigerian digital products.
            </p>
          </div>

          <Link
            href="/dashboard/launches/new"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-deep transition-colors"
          >
            <Plus className="h-4 w-4" />
            Launch a Product (Free)
          </Link>
        </div>

        <div className="space-y-3">
          {launches.map((launch) => (
            <Card
              key={launch.id}
              className="group relative p-5 flex items-start justify-between gap-4 hover:border-emerald-deep/35 hover:shadow-[0_6px_20px_rgba(13,17,14,0.06)] active:scale-[0.99] transition-all duration-150"
            >
              <Link
                href={`/launches/${launch.slug}`}
                aria-label={`View ${launch.title}`}
                className="absolute inset-0 z-0 rounded-3xl"
              />
              <div className="relative z-10 flex items-start gap-3.5 min-w-0 flex-1 pointer-events-none">
                {launch.product.logo_url ? (
                  <img
                    src={launch.product.logo_url}
                    alt={`${launch.product.name} logo`}
                    className="h-11 w-11 shrink-0 rounded-xl border border-border-subtle bg-surface object-cover mt-0.5"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-muted font-display text-sm font-bold text-emerald-deep mt-0.5">
                    {launch.product.name.slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/launches/${launch.slug}`}
                      className="font-display text-lg font-bold text-ink group-hover:text-emerald-deep transition-colors"
                    >
                      {launch.title}
                    </Link>
                    <Badge variant="dark" className="capitalize">
                      {launch.status}
                    </Badge>
                    <Badge variant="emerald">{launch.product.category_name}</Badge>
                  </div>

                  <p className="mt-1.5 text-sm text-ink-muted line-clamp-2">
                    {launch.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                    <Link
                      href={`/products/${launch.product.slug}`}
                      className="pointer-events-auto relative z-10 font-semibold text-emerald-deep hover:underline"
                    >
                      {launch.product.name}
                    </Link>
                    {launch.launch_date && (
                      <span>Launch date: {launch.launch_date}</span>
                    )}
                    <a
                      href={launch.product.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pointer-events-auto relative z-10 inline-flex items-center gap-0.5 hover:text-ink"
                    >
                      Visit site <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>

              <Link
                href={`/launches/${launch.slug}`}
                className="relative z-10 flex shrink-0 flex-col items-center justify-center rounded-xl border border-border-subtle bg-canvas px-3.5 py-2 min-w-[56px] hover:border-emerald-deep/40 hover:bg-emerald-soft active:scale-95 transition-all"
              >
                <ChevronUp className="h-4 w-4 text-emerald-deep" />
                <span className="font-mono text-xs font-semibold text-ink">
                  {launch.vote_count}
                </span>
              </Link>
            </Card>
          ))}
        </div>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
