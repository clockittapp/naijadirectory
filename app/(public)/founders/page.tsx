import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, ArrowUpRight, BadgeCheck } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getPublicFounders } from "@/modules/founders/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import {
  buildItemListJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Nigerian Founders & Builders",
  description:
    "Discover the Nigerian founders, engineers, and product teams behind SaaS and digital tools.",
  path: "/founders",
});

export default async function FoundersPage() {
  const [session, founders] = await Promise.all([
    getCurrentSession(),
    getPublicFounders(),
  ]);

  const isPreview = founders[0]?.source === "dev_preview";

  const structuredData =
    founders.length > 0
      ? buildItemListJsonLd({
          name: "Nigerian Founders & Builders",
          description:
            "Public profiles of Nigerian founders, engineers, and makers on NaijaDirectory.",
          path: "/founders",
          items: founders.map((f) => ({
            name: f.display_name,
            path: `/founders/${f.username}`,
            description: f.bio ?? undefined,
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Founders &amp; Builders
          </h1>
          {isPreview && <Badge variant="default">Dev Preview</Badge>}
        </div>
        <p className="mt-1.5 text-sm text-ink-muted">
          Meet the Nigerian builders shipping software products, APIs, and
          digital platforms.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {founders.map((founder) => (
            <Link
              key={founder.id}
              href={`/founders/${founder.username}`}
              className="group block"
            >
              <Card className="h-full p-5 transition-all group-hover:border-emerald-deep/40 group-hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar
                      src={founder.avatar_url}
                      name={founder.display_name}
                      size="md"
                      className="h-12 w-12 text-base"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="font-display text-base font-bold text-ink group-hover:text-emerald-deep transition-colors">
                          {founder.display_name}
                        </h2>
                        {founder.is_verified && (
                          <BadgeCheck
                            className="h-4 w-4 shrink-0 text-emerald-deep"
                            aria-label="Verified founder"
                          />
                        )}
                      </div>
                      <p className="font-mono text-xs text-ink-muted">
                        @{founder.username}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-ink-muted group-hover:text-emerald-deep" />
                </div>

                {founder.bio && (
                  <p className="mt-3 text-xs text-ink-muted line-clamp-2 leading-relaxed">
                    {founder.bio}
                  </p>
                )}

                {founder.location && (
                  <p className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                    <MapPin className="h-3 w-3" />
                    {founder.location}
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
