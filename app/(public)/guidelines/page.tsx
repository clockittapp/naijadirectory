import type { Metadata } from "next";
import { getCurrentSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Eligibility & Community Guidelines",
  description:
    "Product eligibility rules, Nigerian connection criteria, and community standards for NaijaDirectory.",
  path: "/guidelines",
});

export default async function GuidelinesPage() {
  const session = await getCurrentSession();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Product Eligibility &amp; Community Guidelines
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            NaijaDirectory is a discovery and launch platform for genuine
            digital products—not a general business directory or physical goods
            marketplace.
          </p>
        </div>

        <Card className="p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            1. Nigerian Connection Requirement
          </h2>
          <p className="text-sm text-ink-muted">
            A product qualifies if at least one of the following applies:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink-muted">
            <li>
              <strong className="text-ink">Nigerian-founded:</strong> At least
              one founder or core founding-team member is Nigerian.
            </li>
            <li>
              <strong className="text-ink">Nigerian-built:</strong> The product
              was developed by an individual or team based in Nigeria.
            </li>
            <li>
              <strong className="text-ink">Nigerian-origin:</strong> The product
              originated from a Nigerian founder or team and may now operate
              internationally, including for diaspora users.
            </li>
          </ul>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            2. Eligible Digital Product Types
          </h2>
          <p className="text-sm text-ink-muted">
            We list SaaS platforms, web apps, mobile apps, AI tools, Fintech,
            EdTech, HealthTech, PropTech, digital marketplaces, APIs &amp; SDKs,
            developer tools, productivity software, cybersecurity tools, and
            e-commerce software.
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            3. Excluded Submissions
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink-muted">
            <li>Clothing, electronics, household items, or physical consumer goods.</li>
            <li>Ordinary company brochure websites that are not themselves a digital product.</li>
            <li>Offline-only services or general business directories.</li>
            <li>Placeholder pages with no functioning product or credible product info.</li>
            <li>Impersonated products or fraudulent/harmful services.</li>
          </ul>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
