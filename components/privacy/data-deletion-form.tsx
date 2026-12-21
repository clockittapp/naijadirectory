"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

interface DeletionState {
  status: "idle" | "submitting" | "success" | "error";
  message?: string;
  requestId?: string;
}

interface DataDeletionFormProps {
  defaultEmail?: string;
}

const DELETION_REASONS = [
  "Getting too many emails or notifications",
  "Not using NaijaDirectory anymore",
  "Found it hard to set up or list a product",
  "Privacy or data concerns",
  "Other reason",
] as const;

export function DataDeletionForm({ defaultEmail = "" }: DataDeletionFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [confirming, setConfirming] = useState(false);
  const [selectedReason, setSelectedReason] = useState("");
  const [details, setDetails] = useState("");
  const [state, setState] = useState<DeletionState>({ status: "idle" });

  function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) {
      setState({
        status: "error",
        message: "Please enter your account email address first.",
      });
      return;
    }
    setState({ status: "idle" });
    setConfirming(true);
  }

  function handleKeepAccount() {
    setConfirming(false);
    setState({ status: "idle" });
  }

  async function handleConfirmDelete() {
    setState({ status: "submitting" });

    const combinedReason = [selectedReason, details.trim()]
      .filter(Boolean)
      .join(" — ")
      .slice(0, 1000);

    try {
      const response = await fetch("/api/privacy/delete-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          reason: combinedReason || undefined,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        requestId?: string;
      };

      if (!response.ok) {
        setState({
          status: "error",
          message:
            data.error ?? "Unable to submit your request. Please try again.",
        });
        return;
      }

      setConfirming(false);
      setSelectedReason("");
      setDetails("");
      if (!defaultEmail) {
        setEmail("");
      }
      setState({
        status: "success",
        requestId: data.requestId,
        message:
          "Your account deletion request has been recorded. We will process it within 30 days.",
      });
    } catch {
      setState({
        status: "error",
        message:
          "Network error while submitting your request. Please try again.",
      });
    }
  }

  return (
    <div
      className="space-y-4 rounded-2xl border border-border-subtle bg-surface p-5"
      aria-labelledby="delete-data-heading"
    >
      {!confirming ? (
        <form onSubmit={handleContinue} className="space-y-4">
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

          {state.status === "error" && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {state.message}
            </p>
          )}

          {state.status === "success" && (
            <div
              role="status"
              className="rounded-xl border border-emerald-border bg-emerald-soft p-3 text-xs text-emerald-deep"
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
            className="rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
          >
            Delete My Account
          </button>
        </form>
      ) : (
        <div
          role="region"
          aria-label="Confirm account deletion"
          className="space-y-4"
        >
          <div className="rounded-xl border border-border-subtle bg-canvas p-4 space-y-2">
            <h3 className="font-display text-base font-bold text-ink">
              Are you sure you want to delete your account?
            </h3>
            <p className="text-xs text-ink-muted leading-relaxed">
              Deleting your account for{" "}
              <span className="font-semibold text-ink">{email}</span> will
              permanently remove your founder profile, submitted products, launch
              threads, and saved activity.
            </p>
            <p className="text-xs text-ink-muted leading-relaxed">
              Want to take a break instead? You can{" "}
              <Link
                href="/dashboard/settings"
                className="font-semibold text-emerald-deep hover:underline"
              >
                update your notification preferences
              </Link>{" "}
              to pause emails without losing your products or history.
            </p>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-ink">
              Why do you want to delete your account?
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DELETION_REASONS.map((option) => (
                <label
                  key={option}
                  className="flex items-center gap-2 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-xs text-ink cursor-pointer hover:border-emerald-deep/40"
                >
                  <input
                    type="radio"
                    name="deletion-reason-option"
                    value={option}
                    checked={selectedReason === option}
                    onChange={() => setSelectedReason(option)}
                    className="accent-emerald-deep"
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="deletion-reason"
              className="block text-xs font-semibold text-ink"
            >
              Anything else you&apos;d like to share? (optional)
            </label>
            <textarea
              id="deletion-reason"
              name="reason"
              rows={3}
              maxLength={800}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Tell us what didn't work for you or how we could improve..."
              className="mt-1.5 w-full rounded-xl border border-border-subtle bg-canvas p-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-emerald-deep"
            />
          </div>

          {state.status === "error" && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {state.message}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleKeepAccount}
              disabled={state.status === "submitting"}
              className="rounded-xl bg-emerald-deep px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest disabled:opacity-60 transition-colors cursor-pointer"
            >
              Keep My Account
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={state.status === "submitting"}
              className="rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {state.status === "submitting"
                ? "Submitting Request..."
                : "Yes, Delete My Account"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
