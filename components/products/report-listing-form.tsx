"use client";

import { useState } from "react";
import Link from "next/link";
import { Flag, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ReportListingFormProps {
  productId: string;
  productName: string;
  productSlug: string;
  isAuthenticated: boolean;
}

const REPORT_REASONS = [
  { value: "broken_or_malicious_link", label: "Broken or malicious link" },
  { value: "fake_or_misleading", label: "Inaccurate or misleading product info" },
  { value: "impersonation", label: "Impersonation or unauthorized claim" },
  { value: "copyright_or_asset", label: "Copyright or trademark concern" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "spam", label: "Spam or non-digital product" },
  { value: "other", label: "Other" },
] as const;

export function ReportListingForm({
  productId,
  productName,
  productSlug,
  isAuthenticated,
}: ReportListingFormProps) {
  const [reason, setReason] = useState<string>(REPORT_REASONS[0].value);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface-muted p-4 text-sm text-ink-muted">
        <p>
          Reporting <strong className="text-ink">{productName}</strong>. Please{" "}
          <Link
            href={`/auth/sign-in?next=${encodeURIComponent(`/guidelines?report=${productSlug}#report`)}`}
            className="font-semibold text-emerald-deep underline"
          >
            sign in
          </Link>{" "}
          to submit a moderation report so we can prevent abuse and follow up if
          needed.
        </p>
      </div>
    );
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-emerald-border bg-emerald-soft p-4 text-sm text-emerald-deep"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-semibold">Report submitted</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Thank you. Our moderation team will review your report for{" "}
            {productName}.
          </p>
        </div>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType: "product",
          targetId: productId,
          reason,
          details: details.trim() || undefined,
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to submit report. Please try again.");
        return;
      }

      setSubmitted(true);
    } catch {
      setError("Network error while submitting report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl border border-border-subtle bg-surface-muted px-3.5 py-2.5 text-xs text-ink-muted">
        Reporting listing:{" "}
        <Link
          href={`/products/${productSlug}`}
          className="font-semibold text-ink hover:text-emerald-deep underline"
        >
          {productName}
        </Link>
      </div>

      <div>
        <label
          htmlFor="report-reason"
          className="block text-xs font-semibold text-ink mb-1.5"
        >
          Reason for report
        </label>
        <select
          id="report-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink focus:border-emerald-deep focus:outline-none"
        >
          {REPORT_REASONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="report-details"
          className="block text-xs font-semibold text-ink mb-1.5"
        >
          Additional details (optional)
        </label>
        <textarea
          id="report-details"
          rows={3}
          maxLength={1000}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Describe the issue, broken URL, or inaccurate information..."
          className="w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-deep focus:outline-none"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      <Button type="submit" disabled={submitting} size="sm" className="gap-1.5">
        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
        {submitting ? "Submitting..." : "Submit Report"}
      </Button>
    </form>
  );
}
