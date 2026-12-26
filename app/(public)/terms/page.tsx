import type { Metadata } from "next";
import { getCurrentSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms of Use",
  description: "Terms of service for NaijaLaunches users and founders.",
  path: "/terms",
});

export default async function TermsPage() {
  const session = await getCurrentSession();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 focus:outline-none"
      >
        <Card className="p-6 sm:p-10 space-y-4">
          <h1 className="font-display text-2xl font-bold text-ink">
            Terms of Use
          </h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            By using NaijaLaunches, you agree to submit accurate product
            information, respect intellectual property, and follow our
            community moderation standards.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-ink-muted">
            <li>Standard product listings and launches are free of charge.</li>
            <li>NaijaLaunches does not guarantee traffic, votes, or revenue.</li>
            <li>Community submissions do not confer ownership; founders must verify ownership separately.</li>
            <li>Moderators and administrators may reject, suspend, or remove listings that violate eligibility rules.</li>
          </ul>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
