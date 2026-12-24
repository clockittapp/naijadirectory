import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Copy,
  ExternalLink,
  Eye,
  Heart,
  Info,
  MousePointerClick,
  Share2,
  Users,
} from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import {
  getFounderDistributionAnalytics,
  type FounderAnalyticsRange,
} from "@/modules/founders/analytics";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card } from "@/components/ui/card";
import { HorizontalBarList } from "@/components/admin/charts";

interface DashboardAnalyticsPageProps {
  searchParams: Promise<{ range?: string }>;
}

const RANGE_OPTIONS: { value: FounderAnalyticsRange; label: string }[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "all", label: "All time" },
];

export default async function DashboardAnalyticsPage({
  searchParams,
}: DashboardAnalyticsPageProps) {
  const session = await requireAuthenticatedSession();
  const sp = await searchParams;
  const range: FounderAnalyticsRange =
    sp.range === "7d" ||
    sp.range === "30d" ||
    sp.range === "90d" ||
    sp.range === "all"
      ? sp.range
      : "30d";

  const report = await getFounderDistributionAnalytics(session.userId, range);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6 focus:outline-none"
      >
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3
                className="h-6 w-6 text-emerald-deep"
                aria-hidden="true"
              />
              <h1 className="font-display text-2xl font-bold text-ink">
                Founder Analytics
              </h1>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Real listing views, unique visitors, outbound website clicks, and
              traffic sources for the products you own.
            </p>
          </div>

          {report.products.length > 0 && (
            <div className="inline-flex w-fit rounded-full border border-border-subtle bg-surface p-1 text-xs">
              {RANGE_OPTIONS.map((opt) => (
                <Link
                  key={opt.value}
                  href={`/dashboard/analytics?range=${opt.value}`}
                  className={
                    range === opt.value
                      ? "rounded-full bg-emerald-deep px-3 py-1 font-semibold text-white"
                      : "rounded-full px-3 py-1 font-medium text-ink-muted hover:text-ink"
                  }
                >
                  {opt.label}
                </Link>
              ))}
            </div>
          )}
        </div>

        {report.products.length === 0 ? (
          <Card className="p-10 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No owned products yet
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Once your founder submission is approved and verified, your
              product&apos;s traffic and referral attribution will appear here.
            </p>
            <Link
              href="/dashboard/products/new"
              className="mt-5 inline-flex rounded-full bg-emerald-deep px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest"
            >
              Submit a Product
            </Link>
          </Card>
        ) : (
          <>
            {/* Overall KPIs */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <Card className="p-4">
                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Views
                </span>
                <p className="mt-1.5 font-display text-2xl font-bold text-ink">
                  {report.totals.views.toLocaleString()}
                </p>
              </Card>
              <Card className="p-4">
                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Unique Visitors
                </span>
                <p className="mt-1.5 font-display text-2xl font-bold text-ink">
                  {report.totals.uniqueVisitors.toLocaleString()}
                </p>
              </Card>
              <Card className="p-4">
                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Website Clicks
                </span>
                <p className="mt-1.5 font-display text-2xl font-bold text-emerald-deep">
                  {report.totals.websiteClicks.toLocaleString()}
                </p>
              </Card>
              <Card className="p-4">
                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
                  Click Rate (CTR)
                </span>
                <p className="mt-1.5 font-display text-2xl font-bold text-ink">
                  {report.totals.clickThroughRatePct}%
                </p>
              </Card>
              <Card className="p-4 col-span-2 sm:col-span-1">
                <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Shares / Copies
                </span>
                <p className="mt-1.5 font-display text-2xl font-bold text-ink">
                  {(
                    report.totals.shares + report.totals.copyLinks
                  ).toLocaleString()}
                </p>
              </Card>
            </section>

            {/* GA4 Attribution Tip */}
            <div className="rounded-2xl border border-emerald-border bg-emerald-soft/50 p-4 flex items-start gap-3 text-xs text-emerald-deep">
              <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                Every click on your listing&apos;s{" "}
                <strong>Visit Website</strong> button includes{" "}
                <code className="font-mono font-semibold">
                  utm_source=naijalaunches&amp;utm_medium=referral
                </code>{" "}
                so you can verify NaijaLaunches traffic directly inside Google
                Analytics 4. Bots and admin activity are excluded.
              </p>
            </div>

            {/* Traffic Attribution Breakdown */}
            <section className="grid gap-4 md:grid-cols-3">
              <Card className="p-5">
                <h2 className="font-display text-sm font-bold text-ink mb-4">
                  Top Traffic Sources
                </h2>
                <HorizontalBarList items={report.topSources} />
              </Card>
              <Card className="p-5">
                <h2 className="font-display text-sm font-bold text-ink mb-4">
                  Campaigns
                </h2>
                <HorizontalBarList items={report.topCampaigns} />
              </Card>
              <Card className="p-5">
                <h2 className="font-display text-sm font-bold text-ink mb-4">
                  Devices
                </h2>
                <HorizontalBarList items={report.devices} />
              </Card>
            </section>

            {/* Daily Trends */}
            {report.dailyTrends.length > 0 && (
              <Card className="p-5">
                <h2 className="font-display text-sm font-bold text-ink mb-3">
                  Daily Traffic Trends
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-border-subtle text-ink-muted">
                      <tr>
                        <th className="py-2 pr-4 font-semibold">Date</th>
                        <th className="py-2 pr-4 font-semibold">Views</th>
                        <th className="py-2 font-semibold">Website Clicks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle/60">
                      {report.dailyTrends.map((point) => (
                        <tr key={point.date}>
                          <td className="py-2 pr-4 font-mono text-ink-muted">
                            {point.date}
                          </td>
                          <td className="py-2 pr-4 font-semibold text-ink">
                            {point.views}
                          </td>
                          <td className="py-2 font-semibold text-emerald-deep">
                            {point.clicks}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Per-Product Breakdown */}
            <section className="space-y-4">
              <h2 className="font-display text-lg font-bold text-ink">
                By Product
              </h2>
              {report.products.map((item) => (
                <Card key={item.productId} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="font-display text-lg font-bold text-ink hover:text-emerald-deep"
                      >
                        {item.productName}
                      </Link>
                      <p className="font-mono text-[11px] text-ink-muted">
                        /products/{item.productSlug} · /go/{item.productSlug}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="text-ink-muted hover:text-ink"
                      >
                        View listing
                      </Link>
                      <Link
                        href={`/dashboard/products/${item.productId}`}
                        className="text-emerald-deep hover:underline"
                      >
                        Manage →
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                      <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                        <Eye className="h-3 w-3" aria-hidden="true" /> Views
                      </span>
                      <p className="mt-1 font-display text-lg font-bold text-ink">
                        {item.views}
                      </p>
                    </div>
                    <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                      <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                        <Users className="h-3 w-3" aria-hidden="true" /> Unique
                      </span>
                      <p className="mt-1 font-display text-lg font-bold text-ink">
                        {item.uniqueVisitors}
                      </p>
                    </div>
                    <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                      <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />{" "}
                        Clicks
                      </span>
                      <p className="mt-1 font-display text-lg font-bold text-emerald-deep">
                        {item.websiteClicks}
                      </p>
                    </div>
                    <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                      <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                        <MousePointerClick
                          className="h-3 w-3"
                          aria-hidden="true"
                        />{" "}
                        CTR
                      </span>
                      <p className="mt-1 font-display text-lg font-bold text-ink">
                        {item.clickThroughRatePct}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                      <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                        <Copy className="h-3 w-3" aria-hidden="true" /> Copies
                      </span>
                      <p className="mt-1 font-display text-lg font-bold text-ink">
                        {item.copyLinks}
                      </p>
                    </div>
                    <div className="rounded-xl bg-canvas p-3 border border-border-subtle">
                      <span className="flex items-center gap-1 text-[11px] text-ink-muted">
                        <Heart className="h-3 w-3" aria-hidden="true" /> Votes
                      </span>
                      <p className="mt-1 font-display text-lg font-bold text-ink">
                        {item.votes}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </section>
          </>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
