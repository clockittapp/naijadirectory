import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  AlertTriangle,
  ExternalLink,
  Globe,
  ShieldCheck,
  Video,
} from "lucide-react";
import {
  getRolePermissionOverrides,
  requireAdminPermission,
} from "@/modules/authentication/service";
import { hasAdminPermission } from "@/lib/permissions/roles";
import { getAdminSubmissionDetail } from "@/modules/admin/submissions";
import { SUBMISSION_STATUS_LABELS } from "@/modules/submissions/lifecycle";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SubmissionReviewActions } from "@/components/admin/submission-review-actions";

export default async function AdminSubmissionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdminPermission("manage_submissions");
  const { id } = await params;

  const [detail, overrides] = await Promise.all([
    getAdminSubmissionDetail(id),
    getRolePermissionOverrides(session.profile?.role),
  ]);

  if (!detail.submission) {
    notFound();
  }

  const sub = detail.submission;
  const payload = sub.submitted_payload ?? {};
  const canPublish = hasAdminPermission(
    session.profile?.role,
    "publish_products",
    overrides
  );

  const name = String(payload.name ?? "Untitled Product");
  const tagline = String(payload.tagline ?? "");
  const shortDescription = String(payload.shortDescription ?? "");
  const fullDescription = String(payload.fullDescription ?? "");
  const problemSolved = payload.problemSolved ? String(payload.problemSolved) : null;
  const targetAudience = payload.targetAudience
    ? String(payload.targetAudience)
    : null;
  const keyFeatures = Array.isArray(payload.keyFeatures)
    ? payload.keyFeatures.map(String)
    : [];
  const pricingModel = String(payload.pricingModel ?? "freemium");
  const websiteUrl = String(payload.websiteUrl ?? "");
  const demoVideoUrl = payload.demoVideoUrl ? String(payload.demoVideoUrl) : null;
  const platforms = Array.isArray(payload.platforms)
    ? payload.platforms.map(String)
    : [];
  const tags = Array.isArray(payload.tags) ? payload.tags.map(String) : [];
  const screenshots = Array.isArray(payload.screenshots)
    ? payload.screenshots.map(String)
    : [];
  const logoUrl = payload.logoUrl ? String(payload.logoUrl) : null;
  const launchDate = payload.launchDate ? String(payload.launchDate) : null;
  const availabilityStatus = String(payload.availabilityStatus ?? "live");
  const companyName = payload.companyName ? String(payload.companyName) : null;
  const nigerianConnectionType = String(
    payload.nigerianConnectionType ?? "nigerian_built"
  );
  const nigerianConnectionDescription = String(
    payload.nigerianConnectionDescription ?? ""
  );
  const confirmedPublishable = Boolean(payload.confirmedPublishable);
  const declaredAuthorized = Boolean(payload.declaredAuthorized);
  const isFlagged = Boolean(payload.flaggedForReview);
  const flagReason = payload.flagReason ? String(payload.flagReason) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/submissions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Submissions
        </Link>

        <div className="flex items-center gap-2">
          {detail.productSlug && (
            <Link
              href={`/products/${detail.productSlug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted"
            >
              View Public Page
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
          {websiteUrl && (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-deep"
            >
              <Globe className="h-3.5 w-3.5" />
              External Preview
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {/* Header Card */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={name}
                className="h-14 w-14 rounded-2xl object-cover border border-border-subtle"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-soft font-display text-lg font-bold text-emerald-deep uppercase">
                {name.slice(0, 2)}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-ink">
                  {name}
                </h1>
                <Badge variant="emerald">
                  {SUBMISSION_STATUS_LABELS[sub.status]}
                </Badge>
                <Badge variant="outline" className="capitalize">
                  {sub.submission_type} submission
                </Badge>
              </div>
              {tagline && (
                <p className="mt-1 text-sm text-ink-muted">{tagline}</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                <span>
                  Submitted{" "}
                  <strong className="text-ink">
                    {new Date(sub.created_at).toLocaleString()}
                  </strong>
                </span>
                <span>·</span>
                <span>
                  By{" "}
                  <strong className="text-ink">
                    {sub.submitter?.display_name ?? "User"}
                  </strong>{" "}
                  (@{sub.submitter?.username ?? "user"})
                </span>
              </div>
            </div>
          </div>
        </div>

        {(detail.duplicateMatches.length > 0 || isFlagged) && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5">
            {detail.duplicateMatches.length > 0 && (
              <p className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Duplicate Domain Detected:{" "}
                {detail.duplicateMatches
                  .map((d) => `${d.name} (${d.publication_status})`)
                  .join(", ")}
              </p>
            )}
            {isFlagged && (
              <p className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Flagged for Review: {flagReason}
              </p>
            )}
          </div>
        )}
      </Card>

      {/* Main 2-column Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Complete Product Information */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6 space-y-5">
            <h2 className="font-display text-base font-bold text-ink">
              Product Details
            </h2>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Short Description
              </h3>
              <p className="mt-1.5 text-sm text-ink leading-relaxed">
                {shortDescription || "—"}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Full Description
              </h3>
              <p className="mt-1.5 text-sm text-ink whitespace-pre-line leading-relaxed">
                {fullDescription || "—"}
              </p>
            </div>

            {problemSolved && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Problem It Solves
                </h3>
                <p className="mt-1.5 text-sm text-ink">{problemSolved}</p>
              </div>
            )}

            {targetAudience && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Target Audience
                </h3>
                <p className="mt-1.5 text-sm text-ink">{targetAudience}</p>
              </div>
            )}

            {keyFeatures.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Key Features
                </h3>
                <ul className="mt-1.5 list-disc pl-5 text-sm text-ink space-y-1">
                  {keyFeatures.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-border-subtle text-xs">
              <div>
                <span className="text-ink-muted">Primary Category:</span>{" "}
                <strong className="text-ink">
                  {detail.categoryName ?? "Uncategorized"}
                </strong>
              </div>
              <div>
                <span className="text-ink-muted">Pricing Model:</span>{" "}
                <strong className="text-ink capitalize">
                  {pricingModel.replace(/_/g, " ")}
                </strong>
              </div>
              <div>
                <span className="text-ink-muted">Availability Status:</span>{" "}
                <strong className="text-ink capitalize">
                  {availabilityStatus.replace(/_/g, " ")}
                </strong>
              </div>
              <div>
                <span className="text-ink-muted">Supported Platforms:</span>{" "}
                <strong className="text-ink capitalize">
                  {platforms.join(", ") || "web"}
                </strong>
              </div>
              {launchDate && (
                <div>
                  <span className="text-ink-muted">Launch Date:</span>{" "}
                  <strong className="text-ink">{launchDate}</strong>
                </div>
              )}
              {tags.length > 0 && (
                <div>
                  <span className="text-ink-muted">Tags:</span>{" "}
                  <strong className="text-ink">{tags.join(", ")}</strong>
                </div>
              )}
            </div>
          </Card>

          {/* Media */}
          {(screenshots.length > 0 || demoVideoUrl) && (
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-ink">
                Media &amp; Demo
              </h2>
              {demoVideoUrl && (
                <div className="flex items-center gap-2 text-xs">
                  <Video className="h-4 w-4 text-emerald-deep" />
                  <a
                    href={demoVideoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-emerald-deep hover:underline"
                  >
                    {demoVideoUrl}
                  </a>
                </div>
              )}
              {screenshots.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {screenshots.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt={`${name} screenshot ${i + 1}`}
                      className="rounded-2xl border border-border-subtle object-cover w-full h-44"
                    />
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Nigerian Connection & Founder Info */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-deep" />
              <h2 className="font-display text-base font-bold text-ink">
                Nigerian Connection &amp; Declaration
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <span className="text-ink-muted">Connection Type:</span>{" "}
                <strong className="text-ink capitalize">
                  {nigerianConnectionType.replace(/_/g, " ")}
                </strong>
              </div>
              {companyName && (
                <div>
                  <span className="text-ink-muted">Company / Studio:</span>{" "}
                  <strong className="text-ink">{companyName}</strong>
                </div>
              )}
            </div>

            <p className="text-sm text-ink leading-relaxed bg-canvas rounded-2xl p-4 border border-border-subtle">
              {nigerianConnectionDescription || "No explanation provided."}
            </p>

            <div className="flex flex-wrap gap-4 text-xs text-ink-muted">
              <span>
                Publishable media confirmed:{" "}
                <strong className="text-ink">
                  {confirmedPublishable ? "Yes" : "Not specified"}
                </strong>
              </span>
              <span>
                Authorized declaration:{" "}
                <strong className="text-ink">
                  {declaredAuthorized ? "Yes" : "Not specified"}
                </strong>
              </span>
            </div>
          </Card>

          {/* Review History */}
          <Card className="p-6">
            <h2 className="font-display text-base font-bold text-ink mb-4">
              Review &amp; Audit History
            </h2>
            {sub.review_notes && (
              <div className="mb-4 rounded-2xl border border-border-subtle bg-canvas p-3.5 text-xs">
                <p className="font-semibold text-ink">Latest Moderator Note</p>
                <p className="mt-1 text-ink-muted">{sub.review_notes}</p>
              </div>
            )}
            {detail.auditHistory.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No moderation actions recorded for this submission yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {detail.auditHistory.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl border border-border-subtle px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-ink capitalize">
                        {log.action.replace(/_/g, " ")}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        by {log.actorName}
                        {log.metadata?.notes
                          ? ` — ${String(log.metadata.notes)}`
                          : ""}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-ink-muted">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right column: Eligibility & Moderation Actions */}
        <div>
          <SubmissionReviewActions
            submissionId={sub.id}
            currentStatus={sub.status}
            isOwnSubmission={sub.submitted_by === session.userId}
            canPublish={canPublish}
          />
        </div>
      </div>
    </div>
  );
}

