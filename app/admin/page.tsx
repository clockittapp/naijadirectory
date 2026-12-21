import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Inbox,
  PackageCheck,
  TrendingUp,
} from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import {
  getOverviewDashboardData,
  type StatWithGrowth,
} from "@/modules/admin/overview";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ApprovalGauge,
  HorizontalBarList,
  TrendChart,
} from "@/components/admin/charts";

function StatCard({ stat }: { stat: StatWithGrowth }) {
  const inner = (
    <Card className="p-4 sm:p-5 hover:border-emerald-deep/40 transition-colors h-full flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-ink-muted">{stat.label}</p>
        {stat.growthPct !== null && (
          <span
            className={
              stat.growthPct >= 0
                ? "inline-flex items-center gap-0.5 rounded-full bg-emerald-soft px-2 py-0.5 text-[10px] font-semibold text-emerald-deep"
                : "inline-flex items-center gap-0.5 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700"
            }
          >
            <TrendingUp className="h-2.5 w-2.5" />
            {stat.growthPct >= 0 ? `+${stat.growthPct}%` : `${stat.growthPct}%`}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-end justify-between">
        <p className="font-display text-2xl font-bold text-ink">
          {stat.value.toLocaleString()}
        </p>
        {stat.href && (
          <ArrowUpRight className="h-4 w-4 text-ink-muted shrink-0" />
        )}
      </div>
    </Card>
  );

  if (stat.href) {
    return (
      <Link href={stat.href} className="block">
        {inner}
      </Link>
    );
  }
  return inner;
}

export default async function AdminOverviewPage() {
  await requireAdminPermission("view_overview");
  const data = await getOverviewDashboardData();

  const statList: StatWithGrowth[] = [
    data.stats.totalSubmitted,
    data.stats.totalPublished,
    data.stats.pendingSubmissions,
    data.stats.underReview,
    data.stats.rejectedSubmissions,
    data.stats.awaitingUpdates,
    data.stats.registeredFounders,
    data.stats.registeredUsers,
    data.stats.publicReviews,
    data.stats.newsletterSubscribers,
  ];

  return (
    <div className="space-y-8">
      {/* Header & Shortcuts */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Platform Overview
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Real-time directory health, submission pipeline, and engagement
            metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/submissions?status=pending"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
          >
            <Inbox className="h-3.5 w-3.5" />
            Review Pending ({data.stats.pendingSubmissions.value})
          </Link>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
          >
            <PackageCheck className="h-3.5 w-3.5" />
            Manage Published
          </Link>
        </div>
      </div>

      {/* 10 Statistics Cards */}
      <section className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
        {statList.map((stat) => (
          <StatCard key={stat.label} stat={stat} />
        ))}
      </section>

      {/* Time-Series & Approval Rate */}
      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                Submissions Over Time
              </h2>
              <p className="text-xs text-ink-muted">Last 14 days</p>
            </div>
            <Badge variant="emerald">Live</Badge>
          </div>
          <TrendChart
            data={data.charts.submissionsOverTime}
            emptyLabel="No submissions recorded in the last 14 days."
          />
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-sm font-bold text-ink">
                Published Products Over Time
              </h2>
              <p className="text-xs text-ink-muted">Last 14 days</p>
            </div>
            <Badge variant="emerald">Live</Badge>
          </div>
          <TrendChart
            data={data.charts.publishedOverTime}
            emptyLabel="No products published in the last 14 days."
            accentColor="#156A42"
          />
        </Card>

        <Card className="p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-sm font-bold text-ink mb-1">
              Review Efficiency
            </h2>
            <p className="text-xs text-ink-muted mb-5">
              Overall submission approval ratio
            </p>
            <ApprovalGauge
              rate={data.charts.approvalRate.rate}
              approvedCount={data.charts.approvalRate.approvedCount}
              totalReviewed={data.charts.approvalRate.totalReviewed}
            />
          </div>
          <div className="mt-5 pt-4 border-t border-border-subtle flex items-center justify-between text-xs text-ink-muted">
            <span>Pending queue</span>
            <Link
              href="/admin/submissions?status=pending"
              className="font-semibold text-emerald-deep hover:underline"
            >
              {data.stats.pendingSubmissions.value} awaiting review →
            </Link>
          </div>
        </Card>
      </section>

      {/* Distribution & Traffic Visualizations */}
      <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Category Distribution
          </h2>
          <HorizontalBarList
            items={data.charts.categoryDistribution}
            emptyLabel="No published products categorized yet."
          />
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Most Viewed Products
          </h2>
          <HorizontalBarList
            items={data.charts.mostViewedProducts}
            emptyLabel="No product detail views tracked yet."
            valueSuffix=" views"
          />
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Most Clicked Products
          </h2>
          <HorizontalBarList
            items={data.charts.mostClickedProducts}
            emptyLabel="No outbound clicks tracked yet."
            valueSuffix=" clicks"
          />
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Top Referring Sources
          </h2>
          <HorizontalBarList
            items={data.charts.topReferrers}
            emptyLabel="No referring traffic sources recorded yet."
          />
        </Card>

        <Card className="p-5 sm:p-6 md:col-span-2 lg:col-span-2">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Visitors by Country
          </h2>
          <HorizontalBarList
            items={data.charts.visitorsByCountry}
            emptyLabel="No country geolocation data recorded yet."
          />
        </Card>
      </section>

      {/* Recent Activity Feeds */}
      <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Latest Submissions */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-bold text-ink">
              Latest Submissions
            </h2>
            <Link
              href="/admin/submissions"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              View all
            </Link>
          </div>
          {data.recent.latestSubmissions.length === 0 ? (
            <p className="text-xs text-ink-muted py-4">No submissions yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recent.latestSubmissions.map((item) => (
                <Link
                  key={item.id}
                  href={`/admin/submissions/${item.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl p-2 hover:bg-surface-muted transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-ink-muted truncate">
                      by {item.submitterName} · {item.submissionType}
                    </p>
                  </div>
                  <Badge variant="emerald" className="capitalize shrink-0">
                    {item.status.replace(/_/g, " ")}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Recently Approved & Published */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-bold text-ink">
              Recently Approved &amp; Published
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              Directory
            </Link>
          </div>
          {data.recent.recentlyPublished.length === 0 &&
          data.recent.recentlyApproved.length === 0 ? (
            <p className="text-xs text-ink-muted py-4">
              No approved or published products yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.recent.recentlyPublished.map((p) => (
                <Link
                  key={p.id}
                  href={`/admin/products/${p.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl p-2 hover:bg-surface-muted transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-deep shrink-0" />
                    <span className="text-xs font-semibold text-ink truncate">
                      {p.name}
                    </span>
                  </span>
                  <Badge variant="emerald">Published</Badge>
                </Link>
              ))}
              {data.recent.recentlyApproved.map((p) => (
                <Link
                  key={p.id}
                  href={`/admin/products/${p.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl p-2 hover:bg-surface-muted transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Clock className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                    <span className="text-xs font-semibold text-ink truncate">
                      {p.name}
                    </span>
                  </span>
                  <Badge variant="default">Approved</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Latest Users */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-bold text-ink">
              Latest User Registrations
            </h2>
            <Link
              href="/admin/users"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              Manage
            </Link>
          </div>
          {data.recent.latestUsers.length === 0 ? (
            <p className="text-xs text-ink-muted py-4">No users yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recent.latestUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-2 rounded-xl p-2 bg-canvas"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">
                      {u.displayName}
                    </p>
                    <p className="text-[11px] font-mono text-ink-muted truncate">
                      @{u.username}
                    </p>
                  </div>
                  <Badge variant="outline" className="capitalize">
                    {u.role}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Reviews */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-bold text-ink">
              Recent Public Reviews
            </h2>
            <Link
              href="/admin/reviews"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              Moderate
            </Link>
          </div>
          {data.recent.recentReviews.length === 0 ? (
            <p className="text-xs text-ink-muted py-4">No reviews yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recent.recentReviews.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl p-2 bg-canvas"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">
                      {r.productName}
                    </p>
                    <p className="text-[11px] text-ink-muted truncate">
                      {r.reviewerName} · {r.rating}/5 stars
                    </p>
                  </div>
                  <Badge
                    variant={r.status === "active" ? "emerald" : "default"}
                    className="capitalize"
                  >
                    {r.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Admin Actions */}
        <Card className="p-5 md:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-bold text-ink">
              Recent Administrator Actions
            </h2>
            <Link
              href="/admin/logs"
              className="text-xs font-semibold text-emerald-deep hover:underline"
            >
              Full Audit Log
            </Link>
          </div>
          {data.recent.recentAdminActions.length === 0 ? (
            <p className="text-xs text-ink-muted py-4">
              No administrative actions recorded yet.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {data.recent.recentAdminActions.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate capitalize">
                      {log.action.replace(/_/g, " ")}
                    </p>
                    <p className="text-[11px] text-ink-muted truncate">
                      {log.actorName} · {log.targetType.replace(/_/g, " ")}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-ink-muted shrink-0">
                    {new Date(log.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
