import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Globe,
  MapPin,
  Pencil,
  Rocket,
} from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getPublicFounderByUsername } from "@/modules/founders/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ProductCard } from "@/components/products/product-card";
import {
  buildBreadcrumbJsonLd,
  buildFounderProfileJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

interface FounderProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: FounderProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  const founder = await getPublicFounderByUsername(username);
  if (!founder) {
    return {
      title: "Founder Not Found",
      robots: { index: false, follow: false },
    };
  }
  return buildPageMetadata({
    title: `${founder.display_name} (@${founder.username})`,
    description:
      founder.bio ??
      `Products and launches by ${founder.display_name} on NaijaLaunches.`,
    path: `/founders/${founder.username}`,
    type: "profile",
  });
}

export default async function FounderProfilePage({
  params,
}: FounderProfilePageProps) {
  const { username } = await params;
  const [session, founder] = await Promise.all([
    getCurrentSession(),
    getPublicFounderByUsername(username),
  ]);

  if (!founder) {
    notFound();
  }

  const isOwnProfile = session?.userId === founder.id;
  const totalVotes = founder.products.reduce((sum, p) => sum + p.vote_count, 0);
  const socialLinks = founder.social_links ?? {};

  const structuredData = [
    buildFounderProfileJsonLd(founder),
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Founders", path: "/founders" },
      { name: founder.display_name, path: `/founders/${founder.username}` },
    ]),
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
        className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 focus:outline-none"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <Breadcrumbs
            items={[
              { name: "Home", path: "/" },
              { name: "Founders", path: "/founders" },
              { name: founder.display_name },
            ]}
          />
          <Link
            href="/founders"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Founders
          </Link>
        </div>

        {/* Centered Profile Header (Product Hunt style) */}
        <section className="flex flex-col items-center text-center">
          <div className="relative">
            <Avatar
              src={founder.avatar_url}
              name={founder.display_name}
              size="xl"
            />
            <span
              title="Maker"
              aria-label="Maker"
              className="absolute -top-1 -left-1 flex h-7 w-7 items-center justify-center rounded-full bg-obsidian text-white font-display text-xs font-bold border-2 border-canvas"
            >
              M
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <h1 className="font-display text-2xl font-bold text-ink">
              {founder.display_name}
            </h1>
            {founder.is_verified && (
              <span title="Verified founder">
                <BadgeCheck
                  className="h-5 w-5 shrink-0 text-emerald-deep"
                  aria-label="Verified founder"
                />
              </span>
            )}
            {founder.source === "dev_preview" && (
              <Badge variant="default">Dev Preview</Badge>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs text-ink-muted">
            <span className="font-mono">@{founder.username}</span>
            {founder.location && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {founder.location}
                </span>
              </>
            )}
          </div>

          {/* Stats Card */}
          <div className="mt-5 grid grid-cols-2 divide-x divide-border-subtle rounded-2xl border border-border-subtle bg-surface px-6 py-3">
            <div className="pr-6 text-left">
              <p className="font-display text-base font-bold text-ink">
                {founder.products.length}
              </p>
              <p className="text-xs text-ink-muted">Products</p>
            </div>
            <div className="pl-6 text-left">
              <p className="font-display text-base font-bold text-ink">
                {totalVotes}
              </p>
              <p className="text-xs text-ink-muted">Total Upvotes</p>
            </div>
          </div>

          {isOwnProfile && (
            <Link
              href="/profile"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-5 py-2 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit my profile
            </Link>
          )}
        </section>

        {/* About */}
        <section className="mt-8 border-t border-border-subtle pt-6">
          <h2 className="font-display text-base font-bold text-ink">About</h2>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            {founder.bio ??
              "Nigerian builder shipping digital products on NaijaLaunches."}
          </p>
        </section>

        {/* Links */}
        {(founder.website_url ||
          socialLinks.linkedin ||
          socialLinks.x ||
          socialLinks.github) && (
          <section className="mt-7 border-t border-border-subtle pt-6">
            <h2 className="font-display text-base font-bold text-ink mb-3">
              Links
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {founder.website_url && (
                <a
                  href={founder.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-ink-muted hover:text-emerald-deep transition-colors"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  Website
                </a>
              )}
              {socialLinks.linkedin && (
                <a
                  href={socialLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-ink-muted hover:text-emerald-deep transition-colors"
                >
                  LinkedIn
                </a>
              )}
              {socialLinks.x && (
                <a
                  href={`https://x.com/${socialLinks.x.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-ink-muted hover:text-emerald-deep transition-colors"
                >
                  X / Twitter
                </a>
              )}
              {socialLinks.github && (
                <a
                  href={`https://github.com/${socialLinks.github.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-ink-muted hover:text-emerald-deep transition-colors"
                >
                  GitHub
                </a>
              )}
            </div>
          </section>
        )}

        {/* Badges */}
        <section className="mt-7 border-t border-border-subtle pt-6">
          <h2 className="font-display text-base font-bold text-ink mb-3">
            Badges
          </h2>
          <div className="flex flex-wrap gap-3">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-border-subtle bg-surface px-3.5 py-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-obsidian text-white">
                <Award className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold text-ink">
                Nigerian Maker
              </span>
            </div>
            {founder.products.length > 0 && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-border-subtle bg-surface px-3.5 py-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-soft text-emerald-deep">
                  <Rocket className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-ink">
                  Shipped {founder.products.length}{" "}
                  {founder.products.length === 1 ? "Product" : "Products"}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Maker History */}
        <section className="mt-7 border-t border-border-subtle pt-6">
          <h2 className="font-display text-base font-bold text-ink mb-3">
            Maker History
          </h2>
          {founder.products.length === 0 ? (
            <Card className="p-8 text-center text-sm text-ink-muted">
              No published products linked to this profile yet.
            </Card>
          ) : (
            <div className="divide-y divide-border-subtle/70">
              {founder.products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="row"
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
