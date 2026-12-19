import Link from "next/link";
import { ArrowLeft, Flag } from "lucide-react";
import { requireAdminOrModeratorSession } from "@/modules/authentication/service";
import { getReportsQueue } from "@/modules/reports/service";
import { SiteHeader } from "@/components/layout/site-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { resolveReportFormAction } from "./actions";

export default async function AdminReportsPage() {
  const [session, reports] = await Promise.all([
    requireAdminOrModeratorSession(),
    getReportsQueue(),
  ]);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Admin Console
        </Link>

        <div className="flex items-center gap-2">
          <Flag className="h-5 w-5 text-emerald-deep" />
          <h1 className="font-display text-2xl font-bold text-ink">
            Abuse &amp; Content Reports
          </h1>
        </div>
        <p className="mt-1 text-sm text-ink-muted mb-6">
          Review reported products, reviews, comments, and profiles.
        </p>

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
              <Card key={report.id} className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="emerald" className="uppercase">
                      {report.target_type}
                    </Badge>
                    <Badge variant="default" className="capitalize">
                      {report.reason.replace(/_/g, " ")}
                    </Badge>
                    <Badge variant="citron" className="capitalize">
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
                  <form action={resolveReportFormAction} className="flex gap-2 shrink-0">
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
      </main>
    </div>
  );
}
