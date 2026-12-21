"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  EyeOff,
  Flag,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { useToast } from "@/components/admin/toast";
import { reviewModerationServerAction } from "@/app/admin/reviews/actions";
import type { AdminReviewRow } from "@/modules/admin/reviews";

export function ReviewsModerationClient({ items }: { items: AdminReviewRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [loadingId, setLoadingId] = React.useState<string | null>(null);
  const [confirmState, setConfirmState] = React.useState<{
    open: boolean;
    reviewId?: string;
    decision?: "reject" | "hide" | "flag" | "delete";
    title: string;
    description: string;
  }>({ open: false, title: "", description: "" });

  const runDecision = async (
    reviewId: string,
    decision: "approve" | "reject" | "hide" | "flag" | "unflag" | "delete",
    note?: string
  ) => {
    setLoadingId(reviewId);
    try {
      const res = await reviewModerationServerAction({
        reviewId,
        decision,
        note,
      });
      if (!res.ok) {
        toast({ title: "Action failed", description: res.error, variant: "error" });
      } else {
        toast({
          title: `Review ${decision === "delete" ? "deleted" : "updated"}`,
          variant: "success",
        });
        router.refresh();
      }
    } finally {
      setLoadingId(null);
      setConfirmState({ open: false, title: "", description: "" });
    }
  };

  if (items.length === 0) {
    return (
      <Card className="p-12 text-center">
        <h2 className="font-display text-lg font-semibold text-ink">
          No reviews match your filters
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Submitted product reviews will appear here for moderation.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((review) => {
        const busy = loadingId === review.id;
        return (
          <Card key={review.id} className="p-5">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/products/${review.productSlug}`}
                    target="_blank"
                    className="font-display text-sm font-bold text-ink hover:text-emerald-deep"
                  >
                    {review.productName}
                  </Link>
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={
                          i < review.rating
                            ? "h-3.5 w-3.5 fill-amber-500 text-amber-500"
                            : "h-3.5 w-3.5 text-border-subtle"
                        }
                      />
                    ))}
                  </span>
                  <Badge
                    variant={
                      review.status === "active"
                        ? "emerald"
                        : review.status === "rejected"
                        ? "dark"
                        : "default"
                    }
                    className="capitalize"
                  >
                    {review.status === "active" ? "approved" : review.status}
                  </Badge>
                  {review.is_flagged && (
                    <Badge variant="dark" className="gap-1">
                      <Flag className="h-3 w-3" />
                      Flagged
                    </Badge>
                  )}
                </div>

                <p className="text-xs font-semibold text-ink">{review.title}</p>
                <p className="text-sm text-ink-muted leading-relaxed">
                  {review.body}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
                  <span>
                    Reviewer:{" "}
                    <strong className="text-ink">{review.reviewerName}</strong>{" "}
                    (@{review.reviewerUsername})
                  </span>
                  <span>·</span>
                  <span>{new Date(review.created_at).toLocaleString()}</span>
                  {review.moderation_note && (
                    <>
                      <span>·</span>
                      <span className="text-ink">
                        Note: {review.moderation_note}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {review.status !== "active" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runDecision(review.id, "approve")}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-deep px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-forest cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                )}
                {review.status !== "rejected" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setConfirmState({
                        open: true,
                        reviewId: review.id,
                        decision: "reject",
                        title: "Reject Review",
                        description:
                          "Rejected reviews are not shown on the public directory. This action is logged.",
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}
                {review.status !== "hidden" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setConfirmState({
                        open: true,
                        reviewId: review.id,
                        decision: "hide",
                        title: "Hide Inappropriate Review",
                        description:
                          "Hide this review from public view while keeping the record for audit purposes.",
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-border-subtle px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    Hide
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    review.is_flagged
                      ? runDecision(review.id, "unflag")
                      : setConfirmState({
                          open: true,
                          reviewId: review.id,
                          decision: "flag",
                          title: "Flag Suspicious Review",
                          description:
                            "Mark this review as suspicious for further investigation.",
                        })
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50/50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  {review.is_flagged ? "Unflag" : "Flag"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    setConfirmState({
                      open: true,
                      reviewId: review.id,
                      decision: "delete",
                      title: "Delete Spam Review",
                      description:
                        "Permanently delete this spam review. This action is recorded in the audit log.",
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </Card>
        );
      })}

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        destructive={confirmState.decision === "delete" || confirmState.decision === "reject"}
        requireReason={confirmState.decision !== "delete"}
        reasonLabel="Moderation Note"
        isSubmitting={Boolean(loadingId)}
        onCancel={() => setConfirmState({ open: false, title: "", description: "" })}
        onConfirm={async (note) => {
          if (confirmState.reviewId && confirmState.decision) {
            await runDecision(confirmState.reviewId, confirmState.decision, note);
          }
        }}
      />
    </div>
  );
}
