import Link from "next/link";
import { ArrowLeft, Bell } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getUserNotifications } from "@/modules/notifications/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { markNotificationReadAction } from "./actions";

export default async function DashboardNotificationsPage() {
  const session = await requireAuthenticatedSession();
  const notifications = await getUserNotifications(session.userId);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-emerald-deep" />
            <h1 className="font-display text-2xl font-bold text-ink">
              Notifications
            </h1>
          </div>
          <Link
            href="/dashboard/settings"
            className="text-xs font-semibold text-emerald-deep hover:underline"
          >
            Email preferences →
          </Link>
        </div>

        {notifications.length === 0 ? (
          <Card className="p-10 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              You&apos;re all caught up
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Submission updates, launch approvals, and comment notifications
              will appear here.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => (
              <Card
                key={item.id}
                className="p-4 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-sm font-bold text-ink">
                      {item.title}
                    </h2>
                    {!item.read_at && <Badge variant="citron">New</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{item.body}</p>
                  {item.target_url && (
                    <Link
                      href={item.target_url}
                      className="mt-2 inline-block text-xs font-semibold text-emerald-deep hover:underline"
                    >
                      Open →
                    </Link>
                  )}
                </div>
                {!item.read_at && (
                  <form action={markNotificationReadAction}>
                    <input
                      type="hidden"
                      name="notificationId"
                      value={item.id}
                    />
                    <button
                      type="submit"
                      className="rounded-lg border border-border-subtle bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Mark read
                    </button>
                  </form>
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
