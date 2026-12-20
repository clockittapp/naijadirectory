import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Megaphone } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getOwnedProductsForFounder } from "@/modules/founders/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card, Input } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  editOwnedProductAction,
  publishProductUpdateAction,
} from "./actions";

interface ManageProductPageProps {
  params: Promise<{ id: string }>;
}

const PLATFORMS = ["web", "android", "ios", "desktop", "api", "other"] as const;

export default async function ManageProductPage({
  params,
}: ManageProductPageProps) {
  const { id } = await params;
  const session = await requireAuthenticatedSession();
  const owned = await getOwnedProductsForFounder(session.userId);
  const product = owned.find((p) => p.id === id);

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <Link
          href="/dashboard/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          My Products
        </Link>

        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-bold text-ink">
            Manage {product.name}
          </h1>
          <Badge variant="emerald">{product.publication_status}</Badge>
        </div>

        <Card className="p-6">
          <h2 className="font-display text-base font-bold text-ink mb-4">
            Product Details
          </h2>
          <form action={editOwnedProductAction} className="space-y-4">
            <input type="hidden" name="productId" value={product.id} />

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Tagline
              </label>
              <Input name="tagline" required defaultValue={product.tagline} />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Short description
              </label>
              <textarea
                name="shortDescription"
                required
                rows={2}
                defaultValue={product.short_description}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Full description
              </label>
              <textarea
                name="fullDescription"
                required
                rows={4}
                defaultValue={product.full_description}
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Pricing model
                </label>
                <select
                  name="pricingModel"
                  defaultValue={product.pricing_model}
                  className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
                >
                  <option value="free">Free</option>
                  <option value="freemium">Freemium</option>
                  <option value="paid">Paid</option>
                  <option value="open_source">Open Source</option>
                  <option value="contact">Contact for Pricing</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Availability
                </label>
                <select
                  name="availabilityStatus"
                  defaultValue={product.availability_status}
                  className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
                >
                  <option value="live">Live</option>
                  <option value="beta">Beta</option>
                  <option value="waitlist">Waitlist</option>
                  <option value="coming_soon">Coming Soon</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((platform) => (
                <label
                  key={platform}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-medium text-ink cursor-pointer"
                >
                  <input
                    type="checkbox"
                    name="platforms"
                    value={platform}
                    defaultChecked={product.platforms.includes(platform)}
                    className="accent-emerald-deep"
                  />
                  <span className="uppercase font-mono">{platform}</span>
                </label>
              ))}
            </div>

            <Button type="submit" variant="primary">
              Save Product Changes
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="font-display text-base font-bold text-ink flex items-center gap-2 mb-4">
            <Megaphone className="h-4 w-4 text-emerald-deep" />
            Publish Product Update
          </h2>
          <form action={publishProductUpdateAction} className="space-y-4">
            <input type="hidden" name="productId" value={product.id} />
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Update title
              </label>
              <Input
                name="title"
                required
                placeholder="e.g. Launched Instant Naira Payouts v2.0"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Details
              </label>
              <textarea
                name="body"
                required
                rows={3}
                placeholder="Share new features, improvements, or availability changes..."
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink"
              />
            </div>
            <Button type="submit" variant="primary">
              Publish Update
            </Button>
          </form>
        </Card>
      </main>
      <MobileBottomNav />
    </div>
  );
}
