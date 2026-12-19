import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Globe, MapPin } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getPublicFounderByUsername } from "@/modules/founders/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProductCard } from "@/components/products/product-card";

interface FounderProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: FounderProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  const founder = await getPublicFounderByUsername(username);
  if (!founder) {
    return { title: "Founder Not Found" };
  }
  return {
    title: `${founder.display_name} (@${founder.username})`,
    description:
      founder.bio ?? `Products and launches by ${founder.display_name} on NaijaDirectory.`,
  };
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

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/founders"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-5"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Founders
        </Link>

        <Card className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-deep text-citron font-display text-2xl font-bold">
              {founder.display_name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-ink">
                  {founder.display_name}
                </h1>
                {founder.source === "dev_preview" && (
                  <Badge variant="default">Dev Preview</Badge>
                )}
              </div>
              <p className="font-mono text-xs text-ink-muted mt-0.5">
                @{founder.username}
              </p>
              {founder.bio && (
                <p className="mt-3 text-sm text-ink-muted max-w-2xl leading-relaxed">
                  {founder.bio}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                {founder.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {founder.location}
                  </span>
                )}
                {founder.website_url && (
                  <a
                    href={founder.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-deep hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Website
                  </a>
                )}
              </div>
            </div>
          </div>
        </Card>

        <section className="mt-8">
          <h2 className="font-display text-lg font-bold text-ink mb-3">
            Products by {founder.display_name}
          </h2>
          {founder.products.length === 0 ? (
            <Card className="p-8 text-center text-sm text-ink-muted">
              No published products linked to this profile yet.
            </Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {founder.products.map((product) => (
                <ProductCard key={product.id} product={product} />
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
