import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getPublicFounders } from "@/modules/founders/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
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
            "Public profiles of Nigerian founders, engineers, and makers on NaijaLaunches.",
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

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 focus:outline-none"
      >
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

        <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 border-t border-border-subtle pt-4">
          {founders.map((founder) => (
            <Link
              key={founder.id}
              href={`/founders/${founder.username}`}
              className="group flex items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-surface-muted/70 transition-colors min-w-0"
            >
              <Avatar
                src={founder.avatar_url}
                name={founder.display_name}
                size="sm"
                className="h-9 w-9 shrink-0 text-xs"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="truncate text-sm font-semibold text-ink group-hover:text-emerald-deep transition-colors">
                    {founder.display_name}
                  </span>
                  {founder.is_verified && (
                    <BadgeCheck
                      className="h-3.5 w-3.5 shrink-0 text-emerald-deep"
                      aria-label="Verified founder"
                    />
                  )}
                </div>
                <p className="truncate font-mono text-[11px] text-ink-muted">
                  @{founder.username}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
