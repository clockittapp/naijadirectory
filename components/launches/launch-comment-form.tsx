"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { postCommentAction } from "@/app/(public)/launches/[slug]/actions";
import { Button } from "@/components/ui/button";

interface LaunchCommentFormProps {
  launchId: string;
  slug: string;
}

export function LaunchCommentForm({ launchId, slug }: LaunchCommentFormProps) {
  const [body, setBody] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) {
      setError("Please enter a comment before posting.");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await postCommentAction(launchId, slug, trimmed);
      if (!result.ok) {
        setError(result.error ?? "Failed to post comment.");
        return;
      }
      setBody("");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
      <textarea
        name="body"
        required
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        disabled={isPending}
        placeholder="Share constructive feedback, ask the founder a question, or congratulate the team..."
        className="w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-deep disabled:opacity-60"
      />
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" size="sm" disabled={isPending}>
        {isPending ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Posting...
          </>
        ) : (
          "Post Comment"
        )}
      </Button>
    </form>
  );
}

