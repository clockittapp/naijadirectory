import Link from "next/link";
import { ArrowLeft, BarChart3, ExternalLink, Eye, Heart } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getFounderAnalytics } from "@/modules/founders/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card } from "@/components/ui/card";

export default async function DashboardAnalyticsPage() {
  const session = await requireAuthenticatedSession();
  const analytics = await getFounderAnalytics(session.userId);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-emerald-deep" />
          <h1 className="font-display text-2xl font-bold text-ink">
            Product Analytics
          </h1>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          Privacy-conscious discovery views, outbound website clicks, and
          community votes for products you own.
        </p>

        {analytics.length === 0 ? (
          <Card className="mt-6 p-10 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No owned products yet
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Once your founder submission is approved and published, product
              analytics will appear here.
            </p>
            <Link
              href="/dashboard/products/new"
              className="mt-5 inline-flex rounded-xl bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest"
            >
              Submit a Product
            </Link>
          </Card>
        ) : (
          <div className="mt-6 space-y-4">
            {analytics.map((item) => (
              <Card key={item.productId} className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="font-display text-lg font-bold text-ink hover:text-emerald-deep"
                  >
                    {item.productName}
                  </Link>
                  <Link
                    href={`/dashboard/products/${item.productId}`}
                    className="text-xs font-semibold text-emerald-deep hover:underline"
                  >
                    Manage →
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                    <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                      <Eye className="h-3.5 w-3.5" /> Detail Views
                    </span>
                    <p className="mt-1 font-display text-xl font-bold text-ink">
                      {item.detailViews}
                    </p>
                  </div>
                  <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                    <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                      <ExternalLink className="h-3.5 w-3.5" /> Outbound Clicks
                    </span>
                    <p className="mt-1 font-display text-xl font-bold text-ink">
                      {item.outboundClicks}
                    </p>
                  </div>
                  <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                    <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                      <Heart className="h-3.5 w-3.5" /> Votes
                    </span>
                    <p className="mt-1 font-display text-xl font-bold text-ink">
                      {item.votes}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
