import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { requireAdminOrModeratorSession } from "@/modules/authentication/service";
import { getAdminConsoleStats } from "@/modules/directory/service";
import { SiteHeader } from "@/components/layout/site-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function AdminPage() {
  const [session, stats] = await Promise.all([
    requireAdminOrModeratorSession(),
    getAdminConsoleStats(),
  ]);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-6 w-6 text-emerald-deep" />
          <h1 className="font-display text-2xl font-bold text-ink">
            Moderation &amp; Admin Console
          </h1>
          <Badge variant="dark" className="uppercase">
            {session.profile?.role}
          </Badge>
        </div>
        <p className="mt-1.5 text-sm text-ink-muted">
          Protected server-side by role checks and PostgreSQL Row Level
          Security.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/admin/submissions" className="block">
            <Card className="p-5 hover:border-emerald-deep/40 transition-colors h-full">
              <h2 className="font-display text-sm font-semibold text-ink">
                Submission Queue →
              </h2>
              <p className="mt-3 font-display text-2xl font-bold text-ink">
                {stats.pendingSubmissions}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Pending &amp; under-review product submissions.
              </p>
            </Card>
          </Link>
          <Card className="p-5">
            <h2 className="font-display text-sm font-semibold text-ink">
              Ownership Claims
            </h2>
            <p className="mt-3 font-display text-2xl font-bold text-ink">
              {stats.pendingVerifications}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Pending domain &amp; social verification records.
            </p>
          </Card>
          <Card className="p-5">
            <h2 className="font-display text-sm font-semibold text-ink">
              Audit Trail
            </h2>
            <p className="mt-3 font-display text-2xl font-bold text-ink">
              {stats.auditLogCount}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Recorded moderation and approval events.
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}

