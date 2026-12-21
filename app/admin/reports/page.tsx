import { Flag } from "lucide-react";
import { requireAdminOrModeratorSession } from "@/modules/authentication/service";
import { getReportsQueue } from "@/modules/reports/service";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { resolveReportFormAction } from "./actions";

export default async function AdminReportsPage() {
  await requireAdminOrModeratorSession();
  const reports = await getReportsQueue();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Flag className="h-6 w-6 text-emerald-deep" />
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Abuse &amp; Content Reports
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Review reported products, reviews, comments, and profiles.
          </p>
        </div>
      </div>

      {reports.length === 0 ? (
        <Card className="p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-ink">
            No open reports
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Reported content will appear here for moderator review.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <Card
              key={report.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="emerald" className="uppercase">
                    {report.target_type}
                  </Badge>
                  <Badge variant="default" className="capitalize">
                    {report.reason.replace(/_/g, " ")}
                  </Badge>
                  <Badge variant="dark" className="capitalize">
                    {report.status}
                  </Badge>
                </div>
                {report.details && (
                  <p className="mt-2 text-sm text-ink">{report.details}</p>
                )}
                <p className="mt-1 font-mono text-[11px] text-ink-muted">
                  Target ID: {report.target_id}
                </p>
              </div>

              {report.status === "open" && (
                <form
                  action={resolveReportFormAction}
                  className="flex gap-2 shrink-0"
                >
                  <input type="hidden" name="reportId" value={report.id} />
                  <button
                    type="submit"
                    name="status"
                    value="resolved"
                    className="rounded-xl bg-emerald-deep px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-forest cursor-pointer"
                  >
                    Mark Resolved
                  </button>
                  <button
                    type="submit"
                    name="status"
                    value="dismissed"
                    className="rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    Dismiss
                  </button>
                </form>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
