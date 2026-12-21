import Link from "next/link";
import { Download, ExternalLink } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getPlatformAnalyticsReport } from "@/modules/admin/analytics";
import { Card } from "@/components/ui/card";
import { HorizontalBarList } from "@/components/admin/charts";

export default async function AdminAnalyticsPage() {
  await requireAdminPermission("view_analytics");
  const report = await getPlatformAnalyticsReport();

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
