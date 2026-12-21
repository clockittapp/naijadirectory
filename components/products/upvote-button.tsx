"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface UpvoteButtonProps {
  productId: string;
  productName: string;
  initialVotes: number;
  initialVoted?: boolean;
  isOwner?: boolean;
  variant?: "card" | "featured" | "detail";
}

export function UpvoteButton({
  productId,
  productName,
  initialVotes,
  initialVoted = false,
  isOwner = false,
  variant = "card",
}: UpvoteButtonProps) {
  const router = useRouter();
  const [voted, setVoted] = React.useState(initialVoted);
  const [votes, setVotes] = React.useState(initialVotes);
  const [pending, setPending] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    setVoted(initialVoted);
    setVotes(initialVotes);
  }, [initialVoted, initialVotes]);

  async function handleToggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (pending || isOwner) return;

    const nextVoted = !voted;
    const prevVoted = voted;
    const prevVotes = votes;

    setErrorMsg(null);
    setVoted(nextVoted);
    setVotes((c) => Math.max(0, c + (nextVoted ? 1 : -1)));
    setPending(true);

    try {
      const res = await fetch(`/api/products/${productId}/vote`, {
        method: "POST",
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        voted?: boolean;
        error?: string;
        requiresAuth?: boolean;
      };

      if (res.status === 401 || data.requiresAuth) {
        setVoted(prevVoted);
        setVotes(prevVotes);
        router.push("/auth/sign-in");
        return;
      }

      if (!res.ok || !data.ok) {
        setVoted(prevVoted);
        setVotes(prevVotes);
        setErrorMsg(data.error ?? "Unable to upvote right now.");
        return;
      }

      if (typeof data.voted === "boolean") {
        setVoted(data.voted);
      }
      router.refresh();
    } catch {
      setVoted(prevVoted);
      setVotes(prevVotes);
      setErrorMsg("Network error. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (variant === "featured") {
    return (
      <div className="relative flex flex-col items-end">
        <button
          type="button"
          onClick={handleToggle}
          disabled={pending || isOwner}
          aria-pressed={voted}
          title={isOwner ? "Founders cannot upvote their own products" : undefined}
          aria-label={
            isOwner
              ? `${productName} has ${votes} upvotes (your product)`
              : `${voted ? "Remove upvote from" : "Upvote"} ${productName} (${votes})`
          }
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-xs font-semibold transition-colors",
            isOwner
              ? "border-border-subtle bg-surface-muted text-ink-muted cursor-not-allowed opacity-75"
              : "cursor-pointer disabled:opacity-60",
            !isOwner &&
              (voted
                ? "border-emerald-deep bg-emerald-deep text-white"
                : "border-emerald-border bg-surface text-ink hover:border-emerald-deep")
          )}
        >
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{votes}</span>
        </button>
        {errorMsg && (
          <span
            role="alert"
            className="mt-1 rounded-lg bg-surface-muted border border-border-subtle px-2 py-0.5 text-[10px] text-ink shadow-sm"
          >
            {errorMsg}
          </span>
        )}
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div className="flex flex-col items-start sm:items-end gap-1">
        <button
          type="button"
          onClick={handleToggle}
          disabled={pending || isOwner}
          aria-pressed={voted}
          title={isOwner ? "Founders cannot upvote their own products" : undefined}
          aria-label={
            isOwner
              ? `${productName} has ${votes} upvotes (your product)`
              : `${voted ? "Remove upvote from" : "Upvote"} ${productName} (${votes})`
          }
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition-colors",
            isOwner
              ? "border-border-subtle bg-surface-muted text-ink-muted cursor-not-allowed opacity-80"
              : "cursor-pointer disabled:opacity-60",
            !isOwner &&
              (voted
                ? "border-emerald-deep bg-emerald-deep text-white"
                : "border-border-subtle bg-surface text-ink hover:border-emerald-deep hover:bg-emerald-soft")
          )}
        >
          <ChevronUp
            className={cn(
              "h-4 w-4",
              isOwner
                ? "text-ink-muted"
                : voted
                ? "text-white"
                : "text-emerald-deep"
            )}
            aria-hidden="true"
          />
          <span>{isOwner ? "Your Product" : voted ? "Upvoted" : "Upvote"}</span>
          <span className="font-mono text-xs opacity-90">{votes}</span>
        </button>
        {errorMsg && (
          <p role="alert" className="text-[11px] font-medium text-ink-muted">
            {errorMsg}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-end">
      <button
        type="button"
        onClick={handleToggle}
        disabled={pending || isOwner}
        aria-pressed={voted}
        title={isOwner ? "Founders cannot upvote their own products" : undefined}
        aria-label={
          isOwner
            ? `${productName} has ${votes} upvotes (your product)`
            : `${voted ? "Remove upvote from" : "Upvote"} ${productName} (${votes})`
        }
        className={cn(
          "flex shrink-0 flex-col items-center justify-center rounded-2xl border px-3 py-2 min-w-[54px] transition-colors",
          isOwner
            ? "border-border-subtle bg-surface-muted text-ink-muted cursor-not-allowed opacity-75"
            : "cursor-pointer disabled:opacity-60",
          !isOwner &&
            (voted
              ? "border-emerald-deep bg-emerald-deep text-white"
              : "border-border-subtle bg-surface-muted/60 text-ink hover:border-emerald-deep hover:bg-emerald-soft")
        )}
      >
        <ChevronUp
          className={cn(
            "h-4 w-4",
            isOwner
              ? "text-ink-muted"
              : voted
              ? "text-white"
              : "text-emerald-deep"
          )}
          aria-hidden="true"
        />
        <span className="font-mono text-xs font-bold">{votes}</span>
      </button>
      {errorMsg && (
        <span
          role="alert"
          className="mt-1 max-w-[160px] text-right text-[10px] font-medium text-ink-muted"
        >
          {errorMsg}
        </span>
      )}
    </div>
  );
}

