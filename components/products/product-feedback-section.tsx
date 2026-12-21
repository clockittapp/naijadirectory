"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquarePlus, Star, CheckCircle2 } from "lucide-react";
import { Card, Input } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import type { ProductReviewItem } from "@/modules/community/service";
import { cn } from "@/lib/utils";

interface ProductFeedbackSectionProps {
  productId: string;
  productName: string;
  reviews: ProductReviewItem[];
  isAuthenticated: boolean;
  ratingAverage: number | null;
  ratingCount: number;
  showAggregateRating: boolean;
}

export function ProductFeedbackSection({
  productId,
  productName,
  reviews,
  isAuthenticated,
  ratingAverage,
  ratingCount,
  showAggregateRating,
}: ProductFeedbackSectionProps) {
  const router = useRouter();
  const [formOpen, setFormOpen] = React.useState(false);
  const [rating, setRating] = React.useState(5);
  const [title, setTitle] = React.useState("");
  const [usageContext, setUsageContext] = React.useState("");
  const [body, setBody] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setPending(true);

    try {
      const res = await fetch(`/api/products/${productId}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          title,
          usageContext: usageContext.trim() || undefined,
          body,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        requiresAuth?: boolean;
      };

      if (res.status === 401 || data.requiresAuth) {
        router.push("/auth/sign-in");
        return;
      }

      if (!res.ok || !data.ok) {
        setErrorMsg(data.error ?? "Could not submit your feedback.");
        return;
      }

      setSuccessMsg("Your feedback has been published.");
      setTitle("");
      setUsageContext("");
      setBody("");
      setFormOpen(false);
      router.refresh();
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card id="feedback" className="p-6 scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-ink">
            Product Feedback
          </h2>
          {showAggregateRating && ratingAverage !== null ? (
            <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Star className="h-4 w-4 fill-emerald-deep text-emerald-deep" />
              <span>{ratingAverage.toFixed(1)}</span>
              <span className="text-xs font-normal text-ink-muted">
                ({ratingCount} {ratingCount === 1 ? "review" : "reviews"})
              </span>
            </div>
          ) : (
            <p className="mt-0.5 text-xs text-ink-muted">
              Share how {productName} works for your workflow.
            </p>
          )}
        </div>

        <Button
          type="button"
          variant={formOpen ? "outline" : "primary"}
          size="sm"
          onClick={() => {
            setErrorMsg(null);
            setSuccessMsg(null);
            setFormOpen((v) => !v);
          }}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
          {formOpen ? "Close Form" : "Give Feedback"}
        </Button>
      </div>

      {successMsg && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-border bg-emerald-soft px-4 py-3 text-xs font-medium text-emerald-deep"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {formOpen && (
        <div className="mt-5 rounded-2xl border border-border-subtle bg-canvas p-4 sm:p-5">
          {!isAuthenticated ? (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-xs text-ink-muted">
                Sign in to share feedback on how {productName} works.
              </p>
              <Link
                href="/auth/sign-in"
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-obsidian px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-deep transition-colors"
              >
                Sign in to give feedback
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`Rate ${value} out of 5`}
                      className="rounded-lg p-1 hover:bg-surface-muted transition-colors cursor-pointer"
                    >
                      <Star
                        className={cn(
                          "h-5 w-5 transition-colors",
                          value <= rating
                            ? "fill-emerald-deep text-emerald-deep"
                            : "text-border-subtle"
                        )}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-medium text-ink-muted">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="feedback-title"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  Summary
                </label>
                <Input
                  id="feedback-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  minLength={3}
                  maxLength={100}
                  placeholder="e.g. Fast setup and reliable webhooks"
                />
              </div>

              <div>
                <label
                  htmlFor="feedback-context"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  How you use it (optional)
                </label>
                <Input
                  id="feedback-context"
                  value={usageContext}
                  onChange={(e) => setUsageContext(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Daily team billing, Lagos e-commerce store"
                />
              </div>

              <div>
                <label
                  htmlFor="feedback-body"
                  className="block text-xs font-semibold text-ink mb-1.5"
                >
                  How does {productName} work for you?
                </label>
                <textarea
                  id="feedback-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  required
                  minLength={15}
                  maxLength={2000}
                  rows={4}
                  placeholder="Describe your experience, what works well, and anything that could be improved..."
                  className="w-full rounded-2xl border border-border-subtle bg-surface px-4 py-3 text-sm text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-deep"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs font-medium text-ink">
                  {errorMsg}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={pending}>
                  {pending ? "Submitting..." : "Submit Feedback"}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="mt-5 space-y-4">
        {reviews.length === 0 ? (
          <p className="text-xs text-ink-muted">
            No feedback yet. Be the first to share how {productName} works.
          </p>
        ) : (
          reviews.map((review) => (
            <div
              key={review.id}
              className="rounded-2xl border border-border-subtle bg-canvas/60 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Avatar
                    src={review.author_avatar_url}
                    name={review.author_name}
                    size="sm"
                  />
                  <div>
                    <p className="text-xs font-semibold text-ink">
                      {review.author_name}
                    </p>
                    <p className="font-mono text-[11px] text-ink-muted">
                      @{review.author_username}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={cn(
                          "h-3.5 w-3.5",
                          star <= review.rating
                            ? "fill-emerald-deep text-emerald-deep"
                            : "text-border-subtle"
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-ink-muted">
                    {new Date(review.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="mt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-sm font-bold text-ink">
                    {review.title}
                  </h3>
                  {review.usage_context && (
                    <Badge variant="emerald">{review.usage_context}</Badge>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-ink-muted leading-relaxed whitespace-pre-line">
                  {review.body}
                </p>
              </div>

              {review.founder_response && (
                <div className="mt-3 rounded-xl border border-emerald-border bg-emerald-soft/60 p-3">
                  <p className="text-[11px] font-bold text-emerald-deep">
                    Founder Response
                  </p>
                  <p className="mt-1 text-xs text-ink leading-relaxed">
                    {review.founder_response}
                  </p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

