import Link from "next/link";
import { ArrowLeft, AlertTriangle, ShieldCheck } from "lucide-react";
import { requireAdminOrModeratorSession } from "@/modules/authentication/service";
import { getModerationQueue } from "@/modules/moderation/service";
import { SUBMISSION_STATUS_LABELS } from "@/modules/submissions/lifecycle";
import type { SubmissionStatus } from "@/types/domain";
import { SiteHeader } from "@/components/layout/site-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { moderateSubmissionFormAction } from "./actions";

interface AdminSubmissionsPageProps {
  searchParams: Promise<{ status?: string }>;
}

const FILTER_TABS: { value: SubmissionStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "under_review", label: "Under Review" },
  { value: "changes_requested", label: "Changes Requested" },
  { value: "published", label: "Published" },
  { value: "rejected", label: "Rejected" },
];

export default async function AdminSubmissionsPage({
  searchParams,
}: AdminSubmissionsPageProps) {
  const params = await searchParams;
  const activeFilter = (params.status as SubmissionStatus | "all") || "all";

  const [session, queue] = await Promise.all([
    requireAdminOrModeratorSession(),
    getModerationQueue(activeFilter),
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

        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-6 w-6 text-emerald-deep" />
          <h1 className="font-display text-2xl font-bold text-ink">
            Submission Moderation Queue
          </h1>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          Review founder submissions and community suggestions. Every action is
          audited.
        </p>

        {/* Status Filter Pills */}
        <div className="mt-5 flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => (
            <Link
              key={tab.value}
              href={
                tab.value === "all"
                  ? "/admin/submissions"
                  : `/admin/submissions?status=${tab.value}`
              }
              className={
                activeFilter === tab.value
                  ? "rounded-full bg-emerald-deep px-4 py-1.5 text-xs font-semibold text-white"
                  : "rounded-full border border-border-subtle bg-surface px-4 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
              }
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {queue.length === 0 ? (
          <Card className="mt-6 p-10 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              Moderation queue is clear
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              No submissions match the selected filter.
            </p>
          </Card>
        ) : (
          <div className="mt-6 space-y-4">
            {queue.map((item) => {
              const payload = item.submitted_payload as Record<string, unknown>;
              const name = String(payload.name ?? "Untitled");
              const url = String(payload.websiteUrl ?? "");
              const description = String(
                payload.shortDescription ?? payload.tagline ?? ""
              );
              const nigerianReason = String(
                payload.nigerianConnectionDescription ?? ""
              );
              const isDuplicate = Boolean(payload.duplicateDetected);
              const isOwnSubmission = item.submitted_by === session.userId;

              return (
                <Card key={item.id} className="p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-ink">
                          {name}
                        </h2>
                        <Badge variant="emerald">
                          {SUBMISSION_STATUS_LABELS[item.status]}
                        </Badge>
                        <Badge variant="default" className="capitalize">
                          {item.submission_type}
                        </Badge>
                        {isDuplicate && (
                          <Badge variant="dark" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Possible Duplicate Domain
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-xs text-ink-muted">
                        {url}
                      </p>
                      <p className="mt-2 text-sm text-ink">{description}</p>
                      {nigerianReason && (
                        <p className="mt-2 text-xs text-ink-muted">
                          <span className="font-semibold text-ink">
                            Nigerian connection:{" "}
                          </span>
                          {nigerianReason}
                        </p>
                      )}
                    </div>

                    <div className="text-xs text-ink-muted shrink-0">
                      Submitted by{" "}
                      <span className="font-mono text-ink">
                        @{item.submitter?.username ?? "user"}
                      </span>
                    </div>
                  </div>

                  {isOwnSubmission ? (
                    <div className="mt-4 rounded-xl bg-surface-muted px-3.5 py-2 text-xs text-ink-muted">
                      Self-approval blocked: another moderator or admin must
                      review your own submission.
                    </div>
                  ) : (
                    <form
                      action={moderateSubmissionFormAction}
                      className="mt-4 border-t border-border-subtle pt-4 space-y-3"
                    >
                      <input type="hidden" name="submissionId" value={item.id} />
                      <input
                        type="text"
                        name="reviewNotes"
                        placeholder="Reason / moderator notes (required for Reject, Request Changes, or Suspend)..."
                        className="h-9 w-full rounded-xl border border-border-subtle bg-canvas px-3 text-xs text-ink"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          name="nextStatus"
                          value="published"
                          className="rounded-xl bg-emerald-deep px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-forest cursor-pointer"
                        >
                          Approve &amp; Publish
                        </button>
                        <button
                          type="submit"
                          name="nextStatus"
                          value="changes_requested"
                          className="rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-deep cursor-pointer"
                        >
                          Request Changes
                        </button>
                        <button
                          type="submit"
                          name="nextStatus"
                          value="rejected"
                          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          Reject
                        </button>
                        {item.status === "published" && (
                          <button
                            type="submit"
                            name="nextStatus"
                            value="suspended"
                            className="rounded-xl border border-border-subtle bg-surface-muted px-3.5 py-2 text-xs font-medium text-ink cursor-pointer"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </form>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
