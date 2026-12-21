"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  MessageSquareWarning,
  PauseCircle,
  Archive,
  Flag,
  Rocket,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { useToast } from "@/components/admin/toast";
import {
  flagSubmissionAction,
  moderateSubmissionAction,
} from "@/app/admin/submissions/actions";
import type { SubmissionStatus } from "@/types/domain";

interface Props {
  submissionId: string;
  currentStatus: SubmissionStatus;
  isOwnSubmission: boolean;
  canPublish: boolean;
}

const ELIGIBILITY_CHECKS = [
  "Product is genuinely digital (SaaS, AI tool, API, app, or software platform)",
  "Has a working, accessible website, app, or product presence",
  "Legitimate Nigerian founder, team, company, or verifiable Nigerian connection",
  "Not a physical consumer product or ordinary brochure business website",
  "Information is accurate, complete, and appropriate for public directory",
];

export function SubmissionReviewActions({
  submissionId,
  currentStatus,
  isOwnSubmission,
  canPublish,
}: Props) {
  const router = useRouter();
  const { toast } = useToast();
  const [checks, setChecks] = React.useState<boolean[]>(
    ELIGIBILITY_CHECKS.map(() => false)
  );
  const [notes, setNotes] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const [modalState, setModalState] = React.useState<{
    open: boolean;
    action: SubmissionStatus | "flag" | null;
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
    requireReason: boolean;
  }>({
    open: false,
    action: null,
    title: "",
    description: "",
    confirmLabel: "Confirm",
    destructive: false,
    requireReason: false,
  });

  const allChecked = checks.every(Boolean);

  const runModeration = async (
    nextStatus: SubmissionStatus,
    reviewNotes?: string
  ) => {
    setLoading(true);
    try {
      const res = await moderateSubmissionAction({
        submissionId,
        nextStatus,
        reviewNotes: reviewNotes ?? (notes.trim() || undefined),
      });
      if (!res.ok) {
        toast({
          title: "Action failed",
          description: res.error ?? "Could not update submission.",
          variant: "error",
        });
      } else {
        toast({
          title: "Submission updated",
          description: `Status changed to ${nextStatus.replace(/_/g, " ")}.`,
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setLoading(false);
      setModalState((prev) => ({ ...prev, open: false }));
    }
  };

  const runFlag = async (reason?: string) => {
    if (!reason) return;
    setLoading(true);
    try {
      const res = await flagSubmissionAction({
        submissionId,
        flagReason: reason,
      });
      if (!res.ok) {
        toast({
          title: "Flag failed",
          description: res.error,
          variant: "error",
        });
      } else {
        toast({
          title: "Submission flagged",
          description: "Marked for additional editorial review.",
          variant: "info",
        });
        router.refresh();
      }
    } finally {
      setLoading(false);
      setModalState((prev) => ({ ...prev, open: false }));
    }
  };

  if (isOwnSubmission) {
    return (
      <Card className="p-5 border-amber-200 bg-amber-50/40">
        <p className="text-xs font-semibold text-ink">
          Self-Approval Blocked
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Another moderator or administrator must review and approve your own
          submission.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Eligibility Checklist */}
      <Card className="p-5">
        <h3 className="font-display text-sm font-bold text-ink mb-3">
          Nigerian Digital Product Eligibility
        </h3>
        <div className="space-y-2.5">
          {ELIGIBILITY_CHECKS.map((label, idx) => (
            <label
              key={label}
              className="flex items-start gap-2.5 text-xs text-ink cursor-pointer"
            >
              <input
                type="checkbox"
                checked={checks[idx]}
                onChange={(e) => {
                  const next = [...checks];
                  next[idx] = e.target.checked;
                  setChecks(next);
                }}
                className="mt-0.5 h-4 w-4 rounded border-border-subtle accent-emerald-deep"
              />
              <span className="leading-snug">{label}</span>
            </label>
          ))}
        </div>
        {!allChecked && (
          <p className="mt-3 text-[11px] text-ink-muted">
            Verify all eligibility criteria above before approving or publishing.
          </p>
        )}
      </Card>

      {/* Review Notes & Workflow Actions */}
      <Card className="p-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Moderator Review Notes
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Optional for approval; required for Request Changes, Reject, or Suspend..."
            className="w-full rounded-2xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-deep"
          />
        </div>

        <div className="flex flex-col gap-2">
          {currentStatus === "pending" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => runModeration("under_review")}
              className="w-full justify-start"
            >
              <Clock className="h-3.5 w-3.5" />
              Mark Under Review
            </Button>
          )}

          {(currentStatus === "pending" ||
            currentStatus === "under_review") && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || !allChecked}
              onClick={() => runModeration("approved")}
              className="w-full justify-start"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-deep" />
              Approve Submission
            </Button>
          )}

          {canPublish &&
            (currentStatus === "pending" ||
              currentStatus === "under_review" ||
              currentStatus === "approved" ||
              currentStatus === "suspended" ||
              currentStatus === "archived") && (
              <Button
                type="button"
                variant="emerald"
                size="sm"
                disabled={loading || (!allChecked && currentStatus !== "suspended" && currentStatus !== "archived")}
                onClick={() => runModeration("published")}
                className="w-full justify-start"
              >
                <Rocket className="h-3.5 w-3.5" />
                Publish to Directory
              </Button>
            )}

          {(currentStatus === "pending" ||
            currentStatus === "under_review") && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={loading}
              onClick={() =>
                setModalState({
                  open: true,
                  action: "changes_requested",
                  title: "Request Changes from Founder",
                  description:
                    "Explain what needs to be corrected. The submitter will be notified and can edit and resubmit.",
                  confirmLabel: "Send Change Request",
                  destructive: false,
                  requireReason: true,
                })
              }
              className="w-full justify-start"
            >
              <MessageSquareWarning className="h-3.5 w-3.5" />
              Request Changes
            </Button>
          )}

          {currentStatus !== "rejected" &&
            currentStatus !== "published" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() =>
                  setModalState({
                    open: true,
                    action: "rejected",
                    title: "Reject Submission",
                    description:
                      "A rejection reason is required. The record will be preserved and the submitter will be notified.",
                    confirmLabel: "Reject Submission",
                    destructive: true,
                    requireReason: true,
                  })
                }
                className="w-full justify-start border-red-200 text-red-700 hover:bg-red-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                Reject Submission
              </Button>
            )}

          {currentStatus === "published" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() =>
                setModalState({
                  open: true,
                  action: "suspended",
                  title: "Suspend Published Listing",
                  description:
                    "Temporarily remove this product from public visibility. Its record and history will be preserved.",
                  confirmLabel: "Suspend Listing",
                  destructive: true,
                  requireReason: true,
                })
              }
              className="w-full justify-start"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              Suspend Listing
            </Button>
          )}

          {currentStatus !== "archived" &&
            (currentStatus === "published" ||
              currentStatus === "rejected" ||
              currentStatus === "suspended") && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() =>
                  setModalState({
                    open: true,
                    action: "archived",
                    title: "Archive Listing",
                    description:
                      "Remove this listing from active management without deleting its record.",
                    confirmLabel: "Archive",
                    destructive: false,
                    requireReason: false,
                  })
                }
                className="w-full justify-start"
              >
                <Archive className="h-3.5 w-3.5" />
                Archive Listing
              </Button>
            )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={loading}
            onClick={() =>
              setModalState({
                open: true,
                action: "flag",
                title: "Flag for Additional Review",
                description:
                  "Mark this submission as suspicious, duplicate, or incomplete for senior review.",
                confirmLabel: "Flag Submission",
                destructive: false,
                requireReason: true,
              })
            }
            className="w-full justify-start text-amber-700 hover:bg-amber-50"
          >
            <Flag className="h-3.5 w-3.5" />
            Flag Suspicious / Incomplete
          </Button>
        </div>
      </Card>

      <ConfirmModal
        open={modalState.open}
        title={modalState.title}
        description={modalState.description}
        confirmLabel={modalState.confirmLabel}
        destructive={modalState.destructive}
        requireReason={modalState.requireReason}
        isSubmitting={loading}
        onCancel={() => setModalState((prev) => ({ ...prev, open: false }))}
        onConfirm={async (reason) => {
          if (modalState.action === "flag") {
            await runFlag(reason);
          } else if (modalState.action) {
            await runModeration(modalState.action, reason);
          }
        }}
      />
    </div>
  );
}
