import type { Metadata } from "next";
import Link from "next/link";
import { Flag, Mail, ShieldCheck, UserCheck } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Card } from "@/components/ui/card";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildPageMetadata,
  serializeJsonLd,
  SITE_NAME,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact & Support",
  description:
    "Get in touch with NaijaLaunches for listing corrections, founder verification, moderation reports, or privacy requests.",
  path: "/contact",
});

export default async function ContactPage() {
  const session = await getCurrentSession();

  const structuredData = [
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Contact", path: "/contact" },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      name: `Contact ${SITE_NAME}`,
      url: buildCanonicalUrl("/contact"),
      description:
        "Support, listing corrections, moderation reports, and privacy requests for NaijaLaunches.",
    },
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <SiteHeader session={session} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 space-y-6 focus:outline-none"
      >
        <Breadcrumbs
          items={[{ name: "Home", path: "/" }, { name: "Contact" }]}
        />

        <header className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Contact &amp; Support
          </h1>
          <p className="text-sm sm:text-base text-ink-muted max-w-2xl leading-relaxed">
            Need to update a listing, claim founder ownership, report a broken
            link, or request data deletion? Use the dedicated self-service
            channels below so our moderation team can act quickly.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-deep font-display font-bold text-base">
              <UserCheck className="h-4 w-4" aria-hidden="true" />
              Founder Ownership &amp; Updates
            </div>
            <p className="text-sm text-ink-muted leading-relaxed">
              Submit a new product, edit your existing listing, or manage your
              founder profile directly from your workspace.
            </p>
            <Link
              href="/dashboard/products"
              className="inline-flex text-xs font-semibold text-emerald-deep hover:underline"
            >
              Open Founder Dashboard →
            </Link>
          </Card>

          <Card className="p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-deep font-display font-bold text-base">
              <Flag className="h-4 w-4" aria-hidden="true" />
              Report a Listing or Broken Link
            </div>
            <p className="text-sm text-ink-muted leading-relaxed">
              Spotted inaccurate information, an impersonated product, or a
              dead link? Use the Report button on any product page or review our
              moderation standards.
            </p>
            <Link
              href="/guidelines#report"
              className="inline-flex text-xs font-semibold text-emerald-deep hover:underline"
            >
              View Reporting &amp; Guidelines →
            </Link>
          </Card>

          <Card className="p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-deep font-display font-bold text-base">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Privacy &amp; Data Deletion
            </div>
            <p className="text-sm text-ink-muted leading-relaxed">
              Request account or personal data deletion at any time. Requests
              are processed within 30 days.
            </p>
            <Link
              href="/privacy#delete-data"
              className="inline-flex text-xs font-semibold text-emerald-deep hover:underline"
            >
              Submit Data Deletion Request →
            </Link>
          </Card>

          <Card className="p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-deep font-display font-bold text-base">
              <Mail className="h-4 w-4" aria-hidden="true" />
              Editorial &amp; AI Integrations
            </div>
            <p className="text-sm text-ink-muted leading-relaxed">
              Read our editorial mission, FAQ, or connect an AI assistant via
              our Model Context Protocol (MCP) endpoint.
            </p>
            <div className="flex flex-wrap gap-3 text-xs font-semibold text-emerald-deep">
              <Link href="/about" className="hover:underline">
                About Us →
              </Link>
              <Link href="/mcp" className="hover:underline">
                MCP Guide →
              </Link>
            </div>
          </Card>
        </div>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
