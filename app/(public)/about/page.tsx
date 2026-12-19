import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About NaijaDirectory",
  description:
    "Learn about NaijaDirectory's mission to make Nigerian-built SaaS and digital products discoverable for free.",
};

export default async function AboutPage() {
  const session = await getCurrentSession();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <Card className="p-6 sm:p-10 space-y-5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            About NaijaDirectory
          </h1>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            NaijaDirectory is a community-supported discovery and launch
            platform for Nigerian-built digital products—helping founders reach
            users and helping users discover useful software made by Nigerian
            builders.
          </p>
          <div className="rounded-2xl bg-surface-muted p-5 border border-border-subtle">
            <h2 className="font-display text-base font-bold text-ink">
              Transparent Listing Model
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Account creation and standard product submissions are currently
              free as we launch, with no hidden fees. In the future, we may
              introduce optional paid options for top listings and featured
              placements, which will always be clearly priced upfront.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/explore"
              className="rounded-xl bg-emerald-deep px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest"
            >
              Explore Directory
            </Link>
            <Link
              href="/guidelines"
              className="rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:bg-surface-muted"
            >
              Read Eligibility Guidelines
            </Link>
          </div>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
