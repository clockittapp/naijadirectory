import Link from "next/link";
import { Download, ExternalLink } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getPlatformAnalyticsReport } from "@/modules/admin/analytics";
import {
  getProductDistributionAnalytics,
  type DistributionRange,
} from "@/modules/admin/distribution";
import { getAppUrl } from "@/lib/env";
import { Card } from "@/components/ui/card";
import { HorizontalBarList } from "@/components/admin/charts";
import { CampaignLinkGenerator } from "@/components/admin/campaign-link-generator";

interface AdminAnalyticsPageProps {
  searchParams: Promise<{ range?: string }>;
}

const RANGE_OPTIONS: { value: DistributionRange; label: string }[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "all", label: "All time" },
];

export default async function AdminAnalyticsPage({
  searchParams,
}: AdminAnalyticsPageProps) {
  await requireAdminPermission("view_analytics");
  const sp = await searchParams;
  const range: DistributionRange =
    sp.range === "7d" || sp.range === "30d" || sp.range === "90d" || sp.range === "all"
      ? sp.range
      : "30d";

  const [report, distribution] = await Promise.all([
    getPlatformAnalyticsReport(),
    getProductDistributionAnalytics(range),
  ]);
  const baseUrl = getAppUrl();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Real platform traffic, product discovery, outbound clicks, and
            submission conversion metrics.
          </p>
        </div>

        <a
          href="/api/admin/analytics/export"
          className="inline-flex items-center gap-2 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors self-start"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV Report
        </a>
      </div>

      {/* Product Distribution Analytics (Real Recorded Events) */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Product Distribution Analytics
            </h2>
            <p className="text-xs text-ink-muted">
              Actual recorded human events (bots &amp; admin traffic excluded).
            </p>
          </div>
          <div className="inline-flex w-fit rounded-full border border-border-subtle bg-surface p-1 text-xs">
            {RANGE_OPTIONS.map((opt) => (
              <Link
                key={opt.value}
                href={`/admin/analytics?range=${opt.value}`}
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
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="p-4">
            <p className="text-xs font-medium text-ink-muted">Product Views</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-ink">
              {distribution.totalViews.toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-ink-muted">Unique Visitors</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-ink">
              {distribution.uniqueVisitors.toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-ink-muted">Website Clicks</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-emerald-deep">
              {distribution.totalClicks.toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-ink-muted">Social Shares</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-ink">
              {distribution.totalShares.toLocaleString()}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-medium text-ink-muted">Links Copied</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-ink">
              {distribution.totalCopyLinks.toLocaleString()}
            </p>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="p-5">
            <h3 className="font-display text-sm font-bold text-ink mb-4">
              Most Viewed Products
            </h3>
            <HorizontalBarList items={distribution.mostViewedProducts} />
          </Card>
          <Card className="p-5">
            <h3 className="font-display text-sm font-bold text-ink mb-4">
              Most Clicked Products
            </h3>
            <HorizontalBarList items={distribution.mostClickedProducts} />
          </Card>
          <Card className="p-5">
            <h3 className="font-display text-sm font-bold text-ink mb-4">
              Top Traffic Sources
            </h3>
            <HorizontalBarList items={distribution.topSources} />
          </Card>
          <Card className="p-5">
            <h3 className="font-display text-sm font-bold text-ink mb-4">
              Campaign Traffic
            </h3>
            <HorizontalBarList items={distribution.topCampaigns} />
          </Card>
        </div>

        {distribution.dailyTrends.length > 0 && (
          <Card className="p-5">
            <h3 className="font-display text-sm font-bold text-ink mb-3">
              Daily Traffic Trends
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-border-subtle text-ink-muted">
                  <tr>
                    <th className="py-2 pr-4 font-semibold">Date</th>
                    <th className="py-2 pr-4 font-semibold">Product Views</th>
                    <th className="py-2 font-semibold">Website Clicks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle/60">
                  {distribution.dailyTrends.map((point) => (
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

        <CampaignLinkGenerator
          products={distribution.publishedProducts}
          baseUrl={baseUrl}
        />
      </section>

      {/* Platform & Submission KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Total Tracked Events</p>
          <p className="mt-2 font-display text-2xl font-bold text-ink">
            {report.platform.totalVisitors.toLocaleString()}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Unique Visitors</p>
          <p className="mt-2 font-display text-2xl font-bold text-ink">
            {report.platform.uniqueVisitors.toLocaleString()}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">Page Views</p>
          <p className="mt-2 font-display text-2xl font-bold text-ink">
            {report.platform.pageViews.toLocaleString()}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-muted">
            Submission-to-Publication
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-emerald-deep">
            {report.submissions.conversionPct}%
          </p>
        </Card>
      </section>

      {/* Submission Funnel Stats */}
      <Card className="p-6">
        <h2 className="font-display text-base font-bold text-ink mb-4">
          Submission Analytics
        </h2>
        <div className="grid gap-4 sm:grid-cols-5 text-xs">
          <div className="rounded-2xl bg-canvas p-4 border border-border-subtle">
            <p className="text-ink-muted">Total Submissions</p>
            <p className="mt-1 font-display text-xl font-bold text-ink">
              {report.submissions.total}
            </p>
          </div>
          <div className="rounded-2xl bg-canvas p-4 border border-border-subtle">
            <p className="text-ink-muted">Pending Queue</p>
            <p className="mt-1 font-display text-xl font-bold text-ink">
              {report.submissions.pending}
            </p>
          </div>
          <div className="rounded-2xl bg-canvas p-4 border border-border-subtle">
            <p className="text-ink-muted">Approval Rate</p>
            <p className="mt-1 font-display text-xl font-bold text-emerald-deep">
              {report.submissions.approvalRatePct}%
            </p>
          </div>
          <div className="rounded-2xl bg-canvas p-4 border border-border-subtle">
            <p className="text-ink-muted">Rejection Rate</p>
            <p className="mt-1 font-display text-xl font-bold text-ink">
              {report.submissions.rejectionRatePct}%
            </p>
          </div>
          <div className="rounded-2xl bg-canvas p-4 border border-border-subtle">
            <p className="text-ink-muted">Avg Review Time</p>
            <p className="mt-1 font-display text-xl font-bold text-ink">
              {report.submissions.avgReviewHours !== null
                ? `${report.submissions.avgReviewHours}h`
                : "—"}
            </p>
          </div>
        </div>
      </Card>

      {/* Breakdown Charts */}
      <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Visitors by Country
          </h2>
          <HorizontalBarList items={report.platform.visitorsByCountry} />
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Traffic Sources
          </h2>
          <HorizontalBarList items={report.platform.trafficSources} />
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Most Visited Pages
          </h2>
          <HorizontalBarList items={report.platform.mostVisitedPages} />
        </Card>
        <Card className="p-5">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Most Discovered Products
          </h2>
          <HorizontalBarList
            items={report.platform.mostDiscoveredProducts}
            valueSuffix=" views"
          />
        </Card>
        <Card className="p-5 md:col-span-2">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Popular Categories
          </h2>
          <HorizontalBarList items={report.platform.popularCategories} />
        </Card>
      </section>

      {/* Individual Product Performance Table */}
      <Card className="overflow-hidden">
        <div className="border-b border-border-subtle px-5 py-4">
          <h2 className="font-display text-base font-bold text-ink">
            Product Discovery &amp; Outbound Clicks
          </h2>
        </div>
        {report.products.length === 0 ? (
          <div className="p-10 text-center text-xs text-ink-muted">
            No published products tracked yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Page Views</th>
                  <th className="px-4 py-3 text-right">Outbound Clicks</th>
                  <th className="px-4 py-3 text-right">Votes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {report.products.slice(0, 30).map((p) => (
                  <tr key={p.productId} className="hover:bg-surface-muted/40">
                    <td className="px-4 py-3 font-semibold text-ink">
                      <Link
                        href={`/products/${p.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 hover:text-emerald-deep"
                      >
                        {p.name}
                        <ExternalLink className="h-3 w-3 text-ink-muted" />
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{p.category}</td>
                    <td className="px-4 py-3 text-right font-mono">
                      {p.detailViews.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {p.outboundClicks.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {p.votes.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
