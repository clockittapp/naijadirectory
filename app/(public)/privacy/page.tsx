import type { Metadata } from "next";
import { getCurrentSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How NaijaDirectory collects, uses, and protects user data.",
};

export default async function PrivacyPage() {
  const session = await getCurrentSession();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <Card className="p-6 sm:p-10 space-y-4">
          <h1 className="font-display text-2xl font-bold text-ink">
            Privacy Policy
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            NaijaDirectory collects only the data necessary to operate the
            directory, authenticate accounts, moderate submissions, and measure
            privacy-conscious product discovery events.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-ink-muted">
            <li>Private email addresses and verification evidence are never exposed publicly.</li>
            <li>Private collections remain private and are excluded from public APIs and search indexing.</li>
            <li>Outbound website clicks use pseudonymous daily keys without storing raw IP addresses.</li>
            <li>Designed in alignment with the Nigeria Data Protection Act.</li>
          </ul>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
