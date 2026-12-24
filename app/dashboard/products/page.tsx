import Link from "next/link";
import { Plus, Clock, AlertCircle, BarChart3 } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getUserSubmissions } from "@/modules/submissions/service";
import { SUBMISSION_STATUS_LABELS } from "@/modules/submissions/lifecycle";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function DashboardProductsPage() {
  const session = await requireAuthenticatedSession();
  const submissions = await getUserSubmissions(session.userId);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">
              My Products &amp; Submissions
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Track moderation status, reviewer feedback, and published
              listings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/dashboard/analytics"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:border-emerald-deep/40 hover:text-emerald-deep transition-colors"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Founder Analytics
            </Link>
            <Link
              href="/dashboard/products/new"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-deep transition-colors"
            >
              <Plus className="h-4 w-4" />
              Submit Product (Free)
            </Link>
          </div>
        </div>

        {submissions.length === 0 ? (
          <Card className="mt-8 p-10 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              No submissions yet
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted max-w-md mx-auto">
              Submit your own Nigerian-built SaaS or recommend a product made by
              another Nigerian founder.
            </p>
            <Link
              href="/dashboard/products/new"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-deep px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest"
            >
              <Plus className="h-4 w-4" />
              Create your first submission
            </Link>
          </Card>
        ) : (
          <div className="mt-6 space-y-3">
            {submissions.map((sub) => {
              const payload = sub.submitted_payload as Record<string, unknown>;
              const name = String(payload.name ?? "Untitled Product");
              const url = String(payload.websiteUrl ?? "");

              return (
                <Card key={sub.id} className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-base font-bold text-ink">
                          {name}
                        </h2>
                        <Badge
                          variant={
                            sub.status === "published"
                              ? "emerald"
                              : sub.status === "changes_requested"
                              ? "dark"
                              : "default"
                          }
                        >
                          {SUBMISSION_STATUS_LABELS[sub.status]}
                        </Badge>
                        <Badge variant="default" className="capitalize">
                          {sub.submission_type}
                        </Badge>
                      </div>
                      {url && (
                        <p className="mt-1 font-mono text-xs text-ink-muted">
                          {url}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(sub.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  {sub.review_notes && (
                    <div className="mt-3 rounded-2xl border border-emerald-border bg-emerald-soft p-3 text-xs text-ink flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">Moderator note: </span>
                        {sub.review_notes}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}
