import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { FounderProfileForm } from "@/components/forms/founder-profile-form";

export default async function DashboardProfilePage() {
  const session = await requireAuthenticatedSession();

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

        <h1 className="font-display text-2xl font-bold text-ink">
          Public Founder Profile
        </h1>
        <p className="mt-1 text-sm text-ink-muted mb-6">
          Customize how you appear on NaijaDirectory. Your email address is
          never shown publicly.
        </p>

        <FounderProfileForm profile={session.profile} />
      </main>
      <MobileBottomNav />
    </div>
  );
}
