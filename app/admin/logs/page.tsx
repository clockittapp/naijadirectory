import Link from "next/link";
import { Search, ScrollText } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getAuditLogsList } from "@/modules/admin/platform";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AdminLogsPageProps {
  searchParams: Promise<{
    search?: string;
    targetType?: string;
    page?: string;
  }>;
}

export default async function AdminLogsPage({
  searchParams,
}: AdminLogsPageProps) {
  await requireAdminPermission("view_logs");
  const params = await searchParams;
  const search = params.search ?? "";
  const targetType = params.targetType ?? "all";
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const { items, total, pageSize } = await getAuditLogsList({
    search,
    targetType,
    page,
    pageSize: 25,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <ScrollText className="h-6 w-6 text-emerald-deep" />
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Admin Activity Logs
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Immutable audit trail of every administrative action ({total}{" "}
            records). Records cannot be modified or erased.
          </p>
        </div>
      </div>

      <Card className="p-4">
        <form
          method="get"
          action="/admin/logs"
          className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Search by action, actor, or notes..."
              className="h-10 w-full rounded-xl border border-border-subtle bg-canvas pl-9 pr-3 text-xs text-ink"
            />
          </div>

          <select
            name="targetType"
            defaultValue={targetType}
            className="h-10 rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
          >
            <option value="all">All Target Types</option>
            <option value="product_submission">Submissions</option>
            <option value="product">Products</option>
            <option value="review">Reviews</option>
            <option value="profile">Users</option>
            <option value="verification_record">Ownership Claims</option>
            <option value="category">Categories</option>
            <option value="featured_placement">Featured Placements</option>
            <option value="launch">Launches</option>
            <option value="platform_settings">Settings</option>
          </select>

          <button
            type="submit"
            className="h-10 rounded-xl bg-obsidian px-4 text-xs font-semibold text-white hover:bg-emerald-deep cursor-pointer"
          >
            Filter
          </button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center text-xs text-ink-muted">
            No audit log entries match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border-subtle bg-canvas text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Administrator</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Status Transition &amp; Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {items.map((log) => {
                  const prev = log.metadata?.previous_status
                    ? String(log.metadata.previous_status)
                    : null;
                  const next = log.metadata?.next_status
                    ? String(log.metadata.next_status)
                    : log.metadata?.new_status
                    ? String(log.metadata.new_status)
                    : null;
                  const notes = log.metadata?.notes
                    ? String(log.metadata.notes)
                    : log.metadata?.review_notes
                    ? String(log.metadata.review_notes)
                    : null;

                  return (
                    <tr key={log.id} className="hover:bg-surface-muted/40">
                      <td className="px-4 py-3 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-ink">
                          {log.actorName}
                        </span>
                        <span className="ml-1 font-mono text-[11px] text-ink-muted">
                          @{log.actorUsername}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="emerald" className="capitalize">
                          {log.action.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 capitalize text-ink-muted">
                        {log.target_type.replace(/_/g, " ")}
                      </td>
                      <td className="px-4 py-3 text-ink">
                        {prev && next && (
                          <span className="font-mono text-[11px] mr-2">
                            {prev} → {next}
                          </span>
                        )}
                        {notes && (
                          <span className="text-ink-muted">{notes}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-ink-muted">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={`/admin/logs?targetType=${targetType}&search=${encodeURIComponent(search)}&page=${page - 1}`}
                className="rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 font-medium text-ink"
              >
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={`/admin/logs?targetType=${targetType}&search=${encodeURIComponent(search)}&page=${page + 1}`}
                className="rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 font-medium text-ink"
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

