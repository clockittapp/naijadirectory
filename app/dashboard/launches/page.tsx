import Link from "next/link";
import { Plus, Rocket } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getUserLaunches } from "@/modules/launches/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function DashboardLaunchesPage() {
  const session = await requireAuthenticatedSession();
  const launches = await getUserLaunches(session.userId);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">
              My Launches
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Schedule and track Product Hunt-style launches for your products.
            </p>
          </div>
          <Link
            href="/dashboard/launches/new"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-deep transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Launch (Free)
          </Link>
        </div>

        {launches.length === 0 ? (
          <Card className="mt-8 p-10 text-center">
            <Rocket className="mx-auto h-8 w-8 text-emerald-deep" />
            <h2 className="mt-3 font-display text-lg font-semibold text-ink">
              No launches yet
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted max-w-md mx-auto">
              Submit a free launch for any published product you own to reach
              early adopters and collect community feedback.
            </p>
            <Link
              href="/dashboard/launches/new"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-deep px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest"
            >
              Create Launch
            </Link>
          </Card>
        ) : (
          <div className="mt-6 space-y-3">
            {launches.map((launch) => (
              <Card
                key={launch.id}
                className="p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base font-bold text-ink">
                      {launch.title}
                    </h2>
                    <Badge variant="emerald" className="capitalize">
                      {launch.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    Product: {launch.products?.name ?? "Product"}
                    {launch.launch_date ? ` · Date: ${launch.launch_date}` : ""}
                  </p>
                </div>
                {launch.status === "published" && (
                  <Link
                    href={`/launches/${launch.slug}`}
                    className="text-xs font-semibold text-emerald-deep hover:underline"
                  >
                    View →
                  </Link>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>
      <MobileBottomNav />
    </div>
  );
}
