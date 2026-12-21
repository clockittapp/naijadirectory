import Link from "next/link";
import { ArrowLeft, Settings } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getNotificationPreferences } from "@/modules/notifications/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { NotificationSettingsForm } from "@/components/forms/notification-settings-form";
import { DataDeletionForm } from "@/components/privacy/data-deletion-form";

export default async function DashboardSettingsPage() {
  const session = await requireAuthenticatedSession();
  const prefs = await getNotificationPreferences(session.userId);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Profile
        </Link>

        <div className="flex items-center gap-2 mb-6">
          <Settings className="h-5 w-5 text-emerald-deep" />
          <h1 className="font-display text-2xl font-bold text-ink">
            Notification &amp; Account Settings
          </h1>
        </div>

        <NotificationSettingsForm initialPrefs={prefs} email={session.email} />

        <section className="mt-8 space-y-3" aria-labelledby="delete-data-heading">
          <div>
            <h2
              id="delete-data-heading"
              className="font-display text-lg font-bold text-ink"
            >
              Delete Account
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Need to close your account? You can submit an account deletion
              request below.
            </p>
          </div>
          <DataDeletionForm defaultEmail={session.email ?? ""} />
        </section>
      </main>
      <MobileBottomNav />
    </div>
  );
}
