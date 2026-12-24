import Link from "next/link";
import type { Metadata } from "next";
import { AlertCircle, ArrowLeft, ShieldCheck } from "lucide-react";
import { confirmDraftSubmissionAction } from "@/app/dashboard/products/confirm/[id]/actions";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  isConfirmationExpired,
  readConfirmationMetadata,
  verifyPayloadIntegrity,
} from "@/lib/mcp/confirmation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedSession } from "@/modules/authentication/service";

export const metadata: Metadata = {
  title: "Confirm Product Submission | NaijaLaunches",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const dynamic = "force-dynamic";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ConfirmSubmissionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireAuthenticatedSession();
  const { id } = await params;
  const { error: errorParam } = await searchParams;

  if (!UUID_PATTERN.test(id)) {
    return (
      <div className="min-h-screen bg-canvas">
        <SiteHeader session={session} />
        <main className="mx-auto max-w-2xl px-4 py-12">
          <Card className="p-6 space-y-3">
            <h1 className="font-display text-lg font-bold text-ink">
              Invalid Submission Link
            </h1>
            <p className="text-sm text-ink-muted">
              This confirmation link is not valid.
            </p>
            <Link
              href="/dashboard/products"
              className="inline-flex text-sm font-semibold text-emerald-deep hover:underline"
            >
              Return to My Submissions
            </Link>
          </Card>
        </main>
        <MobileBottomNav />
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: submission } = supabase
    ? await supabase
        .from("product_submissions")
        .select("id, submitted_by, status, submitted_payload, created_at")
        .eq("id", id)
        .eq("submitted_by", session.userId)
        .maybeSingle()
    : { data: null };

  if (!submission) {
    return (
      <div className="min-h-screen bg-canvas">
        <SiteHeader session={session} />
        <main className="mx-auto max-w-2xl px-4 py-12">
          <Card className="p-6 space-y-3">
            <h1 className="font-display text-lg font-bold text-ink">
              Submission Not Found
            </h1>
            <p className="text-sm text-ink-muted">
              This draft submission does not exist or does not belong to your
              account.
            </p>
            <Link
              href="/dashboard/products"
              className="inline-flex text-sm font-semibold text-emerald-deep hover:underline"
            >
              Return to My Submissions
            </Link>
          </Card>
        </main>
        <MobileBottomNav />
      </div>
    );
  }

  const payload = (submission.submitted_payload ?? {}) as Record<
    string,
    unknown
  >;
  const confirmation = readConfirmationMetadata(payload);
  const expired = confirmation ? isConfirmationExpired(confirmation) : true;
  const integrityOk = confirmation
    ? verifyPayloadIntegrity(payload, confirmation)
    : false;
  const isDraft = submission.status === "draft";
  const canConfirm = isDraft && Boolean(confirmation) && !expired && integrityOk;

  const platforms = Array.isArray(payload.platforms)
    ? payload.platforms.map(String)
    : [];

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
        <Link
          href="/dashboard/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          My Submissions
        </Link>

        <Card className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-ink">
                Confirm Product Submission
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Review every detail prepared by your AI assistant before
                submitting it to the NaijaLaunches editorial review queue.
              </p>
            </div>
          </div>

          {errorParam && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 flex items-start gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorParam}</span>
            </div>
          )}

          {!isDraft && (
            <div className="rounded-xl border border-emerald-border bg-emerald-soft px-4 py-3 text-xs text-ink">
              This submission has already been submitted and currently has status{" "}
              <strong className="capitalize">
                {String(submission.status).replace(/_/g, " ")}
              </strong>
              .
            </div>
          )}

          {isDraft && expired && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              This confirmation window has expired. Please ask your AI assistant
              to prepare a fresh submission preview.
            </div>
          )}

          {isDraft && !integrityOk && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              Submission integrity check failed. Please prepare a new submission.
            </div>
          )}

          {Boolean(payload.duplicateDetected) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              A published product with domain{" "}
              <span className="font-mono font-semibold">
                {String(payload.canonicalDomain ?? "")}
              </span>{" "}
              already exists in the directory. If you confirm, your submission
              will be flagged for moderator review.
            </div>
          )}

          <div className="rounded-xl border border-border-subtle bg-canvas p-5 space-y-4 text-sm">
            <div>
              <span className="text-xs font-medium text-ink-muted">Product</span>
              <p className="font-display text-lg font-bold text-ink">
                {String(payload.name ?? "Untitled Product")}
              </p>
              <p className="text-ink-muted">{String(payload.tagline ?? "")}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-ink-muted">Website</span>
                <p className="font-mono text-ink break-all">
                  {String(payload.websiteUrl ?? "")}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Pricing / Availability</span>
                <p className="capitalize text-ink">
                  {String(payload.pricingModel ?? "")} ·{" "}
                  {String(payload.availabilityStatus ?? "").replace(/_/g, " ")}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Nigerian Connection</span>
                <p className="capitalize text-ink">
                  {String(payload.nigerianConnectionType ?? "").replace(/_/g, " ")}
                </p>
              </div>
              <div>
                <span className="text-ink-muted">Platforms</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {platforms.map((platform) => (
                    <Badge key={platform} variant="default" className="capitalize">
                      {platform}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-ink-muted">
                Short Description
              </span>
              <p className="mt-0.5 text-xs text-ink whitespace-pre-wrap">
                {String(payload.shortDescription ?? "")}
              </p>
            </div>

            <div>
              <span className="text-xs font-medium text-ink-muted">
                Full Description
              </span>
              <p className="mt-0.5 text-xs text-ink whitespace-pre-wrap">
                {String(payload.fullDescription ?? "")}
              </p>
            </div>

            {confirmation && isDraft && (
              <div className="pt-2 border-t border-border-subtle text-[11px] text-ink-muted">
                Confirmation window expires at{" "}
                <span className="font-mono">
                  {new Date(confirmation.expiresAt).toLocaleString()}
                </span>
                . Submissions are never auto-published.
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-3">
            <Link
              href="/dashboard/products"
              className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-border-subtle px-4 text-sm font-semibold text-ink hover:bg-surface-muted"
            >
              Cancel
            </Link>
            {canConfirm && (
              <form action={confirmDraftSubmissionAction} className="flex-1">
                <input type="hidden" name="submissionId" value={submission.id} />
                <Button type="submit" variant="primary" className="w-full h-11">
                  Confirm &amp; Submit
                </Button>
              </form>
            )}
          </div>
        </Card>
      </main>

      <MobileBottomNav />
    </div>
  );
}
