import Link from "next/link";
import { AlertTriangle, ExternalLink, Eye, Search } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getAdminSubmissionsList } from "@/modules/admin/submissions";
import { SUBMISSION_STATUS_LABELS } from "@/modules/submissions/lifecycle";
import type { SubmissionStatus } from "@/types/domain";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProductLogo } from "@/components/ui/product-logo";

interface AdminSubmissionsPageProps {
  searchParams: Promise<{
    status?: string;
    source?: string;
    search?: string;
    sort?: string;
    page?: string;
  }>;
}

const FILTER_TABS: { value: SubmissionStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "under_review", label: "Under Review" },
  { value: "changes_requested", label: "Changes Requested" },
  { value: "approved", label: "Approved" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
  { value: "archived", label: "Archived" },
  { value: "draft", label: "Draft" },
];

export default async function AdminSubmissionsPage({
  searchParams,
}: AdminSubmissionsPageProps) {
  await requireAdminPermission("manage_submissions");
  const params = await searchParams;
  const activeFilter = (params.status as SubmissionStatus | "all") || "all";
  const sourceFilter =
    (params.source as "founder" | "community" | "all") || "all";
  const search = params.search ?? "";
  const sort = params.sort === "oldest" ? "oldest" : "newest";
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const { items, total, pageSize } = await getAdminSubmissionsList({
    status: activeFilter,
    source: sourceFilter,
    search,
    sort,
    page,
    pageSize: 15,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const buildUrl = (overrides: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    const nextStatus = overrides.status ?? activeFilter;
    const nextSource = overrides.source ?? sourceFilter;
    const nextSearch = overrides.search ?? search;
    const nextSort = overrides.sort ?? sort;
    const nextPage = overrides.page ?? 1;

    if (nextStatus && nextStatus !== "all") q.set("status", String(nextStatus));
    if (nextSource && nextSource !== "all") q.set("source", String(nextSource));
    if (nextSearch) q.set("search", String(nextSearch));
    if (nextSort && nextSort !== "newest") q.set("sort", String(nextSort));
    if (Number(nextPage) > 1) q.set("page", String(nextPage));

    const qs = q.toString();
    return qs ? `/admin/submissions?${qs}` : "/admin/submissions";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Product Submissions
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Review founder submissions and community suggestions before
            publication ({total} total).
          </p>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {FILTER_TABS.map((tab) => (
          <Link
            key={tab.value}
            href={buildUrl({ status: tab.value, page: 1 })}
            className={
              activeFilter === tab.value
                ? "rounded-full bg-emerald-deep px-3.5 py-1.5 text-xs font-semibold text-white"
                : "rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
            }
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Search, Source & Sort Bar */}
      <Card className="p-4">
        <form
          method="get"
          action="/admin/submissions"
          className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
        >
          {activeFilter !== "all" && (
            <input type="hidden" name="status" value={activeFilter} />
          )}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search by product name, website URL, or submitter..."
              className="h-10 w-full rounded-xl border border-border-subtle bg-canvas pl-9 pr-3 text-xs text-ink"
            />
          </div>

          <select
            name="source"
            defaultValue={sourceFilter}
            className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
          >
            <option value="all">All Sources</option>
            <option value="founder">Founder</option>
            <option value="community">Community</option>
          </select>

          <select
            name="sort"
            defaultValue={sort}
            className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          <button
            type="submit"
            className="h-10 rounded-xl bg-obsidian px-4 text-xs font-semibold text-white hover:bg-emerald-deep transition-colors cursor-pointer"
          >
            Apply
          </button>
        </form>
      </Card>

      {/* Submissions Table */}
      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No submissions match your filters
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Try clearing your search query or selecting a different status.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Submitted By</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-xs">
                {items.map((item) => {
                  const payload = item.submitted_payload ?? {};
                  const name = String(payload.name ?? "Untitled");
                  const url = String(payload.websiteUrl ?? "");
                  const isDuplicate = Boolean(payload.duplicateDetected);
                  const isFlagged = Boolean(payload.flaggedForReview);

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-surface-muted/50 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <ProductLogo
                            src={payload.logoUrl ? String(payload.logoUrl) : null}
                            name={name}
                            size="sm"
                            rounded="xl"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/admin/submissions/${item.id}`}
                                className="font-semibold text-ink hover:text-emerald-deep truncate max-w-[200px]"
                              >
                                {name}
                              </Link>
                              {(isDuplicate || isFlagged) && (
                                <AlertTriangle
                                  className="h-3.5 w-3.5 text-amber-600 shrink-0"
                                  aria-label="Flagged or duplicate domain"
                                />
                              )}
                            </div>
                            {url && (
                              <a
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-mono text-ink-muted hover:text-ink truncate max-w-[200px]"
                              >
                                {url.replace(/^https?:\/\//, "")}
                                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                              </a>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink">
                          {item.submitter?.display_name ?? "User"}
                        </p>
                        <p className="text-[11px] font-mono text-ink-muted">
                          @{item.submitter?.username ?? "user"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-ink">
                        {item.categoryName}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline" className="capitalize">
                          {item.submission_type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-ink-muted whitespace-nowrap">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            item.status === "published" ||
                            item.status === "approved"
                              ? "emerald"
                              : item.status === "rejected"
                              ? "dark"
                              : "default"
                          }
                        >
                          {SUBMISSION_STATUS_LABELS[item.status]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/admin/submissions/${item.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-soft px-3 py-1.5 text-xs font-semibold text-emerald-deep hover:bg-emerald-deep hover:text-white transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Review
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>
            Page {page} of {totalPages} ({total} submissions)
          </span>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Link
                href={buildUrl({ page: page - 1 })}
                className="rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 font-medium text-ink hover:bg-surface-muted"
              >
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildUrl({ page: page + 1 })}
                className="rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 font-medium text-ink hover:bg-surface-muted"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
