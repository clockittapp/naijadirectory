"use client";

import { useState, type FormEvent } from "react";

interface DeletionState {
  status: "idle" | "submitting" | "success" | "error";
  message?: string;
  requestId?: string;
}

export function DataDeletionForm() {
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [state, setState] = useState<DeletionState>({ status: "idle" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState({ status: "submitting" });

    try {
      const response = await fetch("/api/privacy/delete-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          reason: reason.trim() || undefined,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        requestId?: string;
      };

      if (!response.ok) {
        setState({
          status: "error",
          message: data.error ?? "Unable to submit your request. Please try again.",
        });
        return;
      }

      setEmail("");
      setReason("");
      setState({
        status: "success",
        requestId: data.requestId,
        message:
          "Your data deletion request has been recorded. We will process it within 30 days.",
      });
    } catch {
      setState({
        status: "error",
        message: "Network error while submitting your request. Please try again.",
      });
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-5"
      aria-labelledby="delete-data-heading"
    >
      <div>
        <label
          htmlFor="deletion-email"
          className="block text-xs font-semibold text-ink"
        >
          Account Email Address <span aria-hidden="true">*</span>
        </label>
        <input
          id="deletion-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-1.5 h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-emerald-deep"
        />
      </div>

      <div>
        <label
          htmlFor="deletion-reason"
          className="block text-xs font-semibold text-ink"
        >
          Optional Details (e.g., specific products or account data to delete)
        </label>
        <textarea
          id="deletion-reason"
          name="reason"
          rows={3}
          maxLength={1000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Optional note..."
          className="mt-1.5 w-full rounded-xl border border-border-subtle bg-canvas p-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-emerald-deep"
        />
      </div>

      {state.status === "error" && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {state.message}
        </p>
      )}

      {state.status === "success" && (
        <div
          role="status"
          className="rounded-xl border border-[#C7E6D0] bg-[#E6F4EA] p-3 text-xs text-emerald-deep"
        >
          <p className="font-semibold">{state.message}</p>
          {state.requestId && (
            <p className="mt-1 font-mono text-[11px]">
              Reference ID: {state.requestId}
            </p>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={state.status === "submitting"}
        className="rounded-xl bg-emerald-deep px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest disabled:opacity-60 transition-colors"
      >
        {state.status === "submitting"
          ? "Submitting Request..."
          : "Request Data Deletion"}
      </button>
    </form>
  );
}
