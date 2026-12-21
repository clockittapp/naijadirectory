"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronUp, Loader2 } from "lucide-react";
import { voteLaunchAction } from "@/app/(public)/launches/[slug]/actions";
import { cn } from "@/lib/utils";

interface LaunchVoteButtonProps {
  launchId: string;
  slug: string;
  initialCount: number;
  isAuthenticated: boolean;
}

export function LaunchVoteButton({
  launchId,
  slug,
  initialCount,
  isAuthenticated,
}: LaunchVoteButtonProps) {
  const router = useRouter();
  const [count, setCount] = React.useState(initialCount);
  const [voted, setVoted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setCount(initialCount);
  }, [initialCount]);

  function handleClick() {
    if (!isAuthenticated) {
      router.push(`/auth/sign-in?next=/launches/${encodeURIComponent(slug)}`);
      return;
    }

    setError(null);
    const prevVoted = voted;
    const prevCount = count;
    const nextVoted = !prevVoted;
    setVoted(nextVoted);
    setCount(nextVoted ? prevCount + 1 : Math.max(0, prevCount - 1));

    startTransition(async () => {
      const result = await voteLaunchAction(launchId, slug);
      if (!result.ok) {
        setVoted(prevVoted);
        setCount(prevCount);
        setError(result.error ?? "Unable to update vote.");
        return;
      }
      if (typeof result.voted === "boolean") {
        setVoted(result.voted);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        aria-pressed={voted}
        aria-label={`Upvote launch (${count} votes)`}
        className={cn(
          "flex flex-col items-center justify-center rounded-2xl border px-5 py-3 min-w-[76px] active:scale-95 transition-all cursor-pointer disabled:opacity-80",
          voted
            ? "border-emerald-deep bg-emerald-soft text-emerald-deep shadow-xs"
            : "border-border-subtle bg-canvas text-ink hover:border-emerald-deep hover:bg-emerald-soft/40"
        )}
      >
        {isPending ? (
          <Loader2
            className="h-5 w-5 animate-spin text-emerald-deep"
            aria-hidden="true"
          />
        ) : (
          <ChevronUp
            className={cn(
              "h-5 w-5 transition-transform",
              voted ? "text-emerald-deep -translate-y-0.5" : "text-emerald-deep"
            )}
            aria-hidden="true"
          />
        )}
        <span className="font-mono text-sm font-bold text-ink">{count}</span>
        <span className="text-[10px] text-ink-muted uppercase mt-0.5">
          {voted ? "Upvoted" : "Upvote"}
        </span>
      </button>

      {error && (
        <p role="alert" className="text-[11px] text-red-600 text-right max-w-[180px]">
          {error}
        </p>
      )}
    </div>
  );
}

