import Link from "next/link";
import { ArrowLeft, Bell, Clock, MessageSquare } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getUserNotifications } from "@/modules/notifications/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { markNotificationReadAction } from "./actions";

function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-NG", {
    month: "short",
    day: "numeric",
  });
}

export default async function DashboardNotificationsPage() {
  const session = await requireAuthenticatedSession();
  const notifications = await getUserNotifications(session.userId);
  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} unreadCount={unreadCount} />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-2xl font-bold text-ink">
            Recent notifications
          </h1>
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
          <div className="divide-y divide-border-subtle/70">
            {notifications.map((item) => (
              <div
                key={item.id}
                className="py-5 flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-muted border border-border-subtle text-emerald-deep">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-sm font-bold text-ink">
                        {item.title}
                      </h2>
                      {!item.read_at && <Badge variant="emerald">New</Badge>}
                    </div>
                    <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                      {item.body}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      {item.target_url && (
                        <Link
                          href={item.target_url}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-3.5 py-1 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors"
                        >
                          <MessageSquare
                            className="h-3 w-3 text-ink-muted"
                            aria-hidden="true"
                          />
                          {item.target_url.startsWith("/products/")
                            ? "View product"
                            : item.target_url.startsWith("/launches/")
                              ? "View launch"
                              : "View details"}
                        </Link>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatShortDate(item.created_at)}
                      </span>
                    </div>
                  </div>
                </div>

                {!item.read_at && (
                  <form action={markNotificationReadAction} className="shrink-0">
                    <input
                      type="hidden"
                      name="notificationId"
                      value={item.id}
                    />
                    <button
                      type="submit"
                      className="rounded-full border border-border-subtle bg-surface px-3 py-1 text-[11px] font-medium text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Mark read
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
      <MobileBottomNav />
    </div>
  );
}
