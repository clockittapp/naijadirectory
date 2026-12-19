import Link from "next/link";
import { ArrowLeft, Settings } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getNotificationPreferences } from "@/modules/notifications/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { saveNotificationPreferencesAction } from "./actions";

export default async function DashboardSettingsPage() {
  const session = await requireAuthenticatedSession();
  const prefs = await getNotificationPreferences(session.userId);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>

        <div className="flex items-center gap-2 mb-6">
          <Settings className="h-5 w-5 text-emerald-deep" />
          <h1 className="font-display text-2xl font-bold text-ink">
            Notification &amp; Account Settings
          </h1>
        </div>

        <Card className="p-6">
          <h2 className="font-display text-base font-bold text-ink mb-1">
            Email Notification Preferences
          </h2>
          <p className="text-xs text-ink-muted mb-5">
            Control which non-essential emails NaijaDirectory sends to{" "}
            <span className="font-mono text-ink">{session.email}</span>.
          </p>

          <form action={saveNotificationPreferencesAction} className="space-y-3">
            <label className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm cursor-pointer">
              <span>Product updates from followed founders</span>
              <input
                type="checkbox"
                name="email_product_updates"
                defaultChecked={prefs.email_product_updates}
                className="accent-emerald-deep h-4 w-4"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm cursor-pointer">
              <span>Comments and replies on launches</span>
              <input
                type="checkbox"
                name="email_comments"
                defaultChecked={prefs.email_comments}
                className="accent-emerald-deep h-4 w-4"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm cursor-pointer">
              <span>Launch approvals and scheduling updates</span>
              <input
                type="checkbox"
                name="email_launch_updates"
                defaultChecked={prefs.email_launch_updates}
                className="accent-emerald-deep h-4 w-4"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm cursor-pointer">
              <span>Platform announcements &amp; weekly digest</span>
              <input
                type="checkbox"
                name="email_platform_announcements"
                defaultChecked={prefs.email_platform_announcements}
                className="accent-emerald-deep h-4 w-4"
              />
            </label>

            <div className="pt-2">
              <Button type="submit" variant="primary">
                Save Preferences
              </Button>
            </div>
          </form>
        </Card>
      </main>
      <MobileBottomNav />
    </div>
  );
}
