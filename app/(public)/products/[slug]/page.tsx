import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Flag,
  Globe,
  Rocket,
  Star,
  UserCheck,
} from "lucide-react";
import { getAppUrl } from "@/lib/env";
import { getCurrentSession } from "@/modules/authentication/service";
import { getPublishedProductBySlug } from "@/modules/products/queries";
import {
  AVAILABILITY_LABELS,
  NIGERIAN_CONNECTION_LABELS,
  PRICING_MODEL_LABELS,
  VERIFICATION_LABELS,
} from "@/modules/products/types";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { OutboundVisitButton } from "@/components/products/outbound-visit-button";
import { ProductCard } from "@/components/products/product-card";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getPublishedProductBySlug(slug);

  if (!product) {
    return { title: "Product Not Found" };
  }

  const canonicalUrl = `${getAppUrl()}/products/${product.slug}`;

  return {
    title: `${product.name} — ${product.tagline}`,
    description: product.short_description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${product.name} | NaijaDirectory`,
      description: product.tagline,
      url: canonicalUrl,
      type: "website",
    },
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const [session, { product, related }] = await Promise.all([
    getCurrentSession(),
    getPublishedProductBySlug(slug),
  ]);

  if (!product) {
    notFound();
  }

  const isPreview = product.source === "dev_preview";
  const showAggregateRating =
    product.rating_count >= 3 && product.rating_average !== null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: product.name,
    description: product.short_description,
    applicationCategory: product.category_name,
    operatingSystem: product.platforms.join(", "),
    url: product.website_url,
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-5"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Explore
        </Link>

        {/* Product Header Card */}
        <Card className="p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-border-subtle bg-surface-muted font-display text-2xl font-bold text-emerald-deep">
                {product.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                    {product.name}
                  </h1>
                  {product.verification_status === "verified" && (
                    <Badge variant="emerald" className="gap-1">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified Nigerian Product
                    </Badge>
                  )}
                  {isPreview && <Badge variant="default">Dev Preview</Badge>}
                </div>

                <p className="mt-1.5 text-base text-ink-muted max-w-2xl">
                  {product.tagline}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link href={`/categories/${product.category_slug}`}>
                    <Badge variant="emerald">{product.category_name}</Badge>
                  </Link>
                  <Badge variant="default">
                    {PRICING_MODEL_LABELS[product.pricing_model]}
                  </Badge>
                  <Badge variant="default">
                    {AVAILABILITY_LABELS[product.availability_status]}
                  </Badge>
                  {product.platforms.map((platform) => (
                    <span
                      key={platform}
                      className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[11px] uppercase text-ink-muted"
                    >
                      {platform}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <OutboundVisitButton
                productId={product.id}
                websiteUrl={product.website_url}
                productName={product.name}
              />
              <span className="font-mono text-[11px] text-ink-muted flex items-center gap-1">
                <Globe className="h-3 w-3" />
                {new URL(product.website_url).hostname.replace(/^www\./, "")}
              </span>
            </div>
          </div>
        </Card>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Main Column */}
          <div className="space-y-6 lg:col-span-2">
            <Card className="p-6">
              <h2 className="font-display text-lg font-bold text-ink">
                About {product.name}
              </h2>
              <p className="mt-3 text-sm text-ink-muted leading-relaxed whitespace-pre-line">
                {product.full_description}
              </p>

              {product.tags.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border-subtle pt-4">
                  {product.tags.map((tag) => (
                    <span
                      key={tag.id}
                      className="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-ink-muted"
                    >
                      #{tag.name}
                    </span>
                  ))}
                </div>
              )}
            </Card>

            {/* Nigerian Connection Statement */}
            <Card className="p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-ink">
                  Nigerian Connection
                </h2>
                <Badge variant="emerald">
                  {NIGERIAN_CONNECTION_LABELS[product.nigerian_connection_type]}
                </Badge>
              </div>
              <p className="mt-2.5 text-sm text-ink-muted leading-relaxed">
                {product.nigerian_connection_description}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Verification status:{" "}
                <span className="font-medium text-ink">
                  {VERIFICATION_LABELS[product.verification_status]}
                </span>
              </p>
            </Card>

            {/* Reviews Section */}
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-ink">
                  Community Reviews
                </h2>
                {showAggregateRating ? (
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Star className="h-4 w-4 fill-emerald-deep text-emerald-deep" />
                    <span>{product.rating_average?.toFixed(1)}</span>
                    <span className="text-xs font-normal text-ink-muted">
                      ({product.rating_count} reviews)
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-ink-muted">
                    Not enough reviews for aggregate rating yet
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Registered community members can submit ratings and reviews in
                Phase 5.
              </p>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {product.active_launch && (
              <Card className="p-5 border-emerald-deep/30 bg-[#F9FCF5]">
                <div className="flex items-center gap-2 text-emerald-deep font-display font-bold text-sm">
                  <Rocket className="h-4 w-4" />
                  Active Launch
                </div>
                <p className="mt-2 text-sm font-semibold text-ink">
                  {product.active_launch.title}
                </p>
                {product.active_launch.launch_date && (
                  <p className="mt-1 text-xs text-ink-muted">
                    Launch date: {product.active_launch.launch_date}
                  </p>
                )}
              </Card>
            )}

            <Card className="p-5">
              <h2 className="font-display text-sm font-bold text-ink flex items-center gap-1.5">
                <UserCheck className="h-4 w-4 text-emerald-deep" />
                Founders &amp; Builders
              </h2>
              {product.founders.length > 0 ? (
                <ul className="mt-3 space-y-2.5">
                  {product.founders.map((founder) => (
                    <li
                      key={founder.username}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-ink">
                        {founder.display_name}
                      </span>
                      <span className="font-mono text-ink-muted">
                        @{founder.username}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-ink-muted">
                  Community-listed product. Founders can claim ownership after
                  verification.
                </p>
              )}
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-muted">
                  Spotted an issue or broken link?
                </span>
                <Link
                  href={`/guidelines?report=${product.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-red-600 transition-colors"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report
                </Link>
              </div>
            </Card>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-lg font-bold text-ink mb-3">
              More in {product.category_name}
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
