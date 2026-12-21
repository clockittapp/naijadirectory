import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, UserCog } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getUserNotifications } from "@/modules/notifications/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { FounderProfileForm } from "@/components/forms/founder-profile-form";

export const metadata: Metadata = {
  title: "Edit Profile Details & Picture",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function EditProfilePage() {
  const session = await requireAuthenticatedSession();
  const notifications = await getUserNotifications(session.userId);
  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} unreadCount={unreadCount} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Profile
        </Link>

        <div className="flex items-center gap-2.5">
          <UserCog className="h-5 w-5 text-emerald-deep" aria-hidden="true" />
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">
              Profile Details &amp; Picture
            </h1>
            <p className="text-xs text-ink-muted mt-0.5">
              Update your display name, username, bio, links, and profile
              picture.
            </p>
          </div>
        </div>

        <FounderProfileForm profile={session.profile} />
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
