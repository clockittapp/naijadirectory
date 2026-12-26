import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentSession } from "@/modules/authentication/service";
import { getPublishedProductBySlug } from "@/modules/products/queries";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Card } from "@/components/ui/card";
import { ReportListingForm } from "@/components/products/report-listing-form";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Eligibility & Community Guidelines",
  description:
    "Product eligibility rules, Nigerian connection criteria, verification standards, and moderation guidelines for NaijaLaunches.",
  path: "/guidelines",
});

interface GuidelinesPageProps {
  searchParams: Promise<{ report?: string }>;
}

export default async function GuidelinesPage({
  searchParams,
}: GuidelinesPageProps) {
  const { report } = await searchParams;
  const reportSlug = report?.trim().toLowerCase();

  const [session, reportedProductResult] = await Promise.all([
    getCurrentSession(),
    reportSlug ? getPublishedProductBySlug(reportSlug) : Promise.resolve(null),
  ]);

  const reportedProduct = reportedProductResult?.product ?? null;

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Eligibility & Guidelines", path: "/guidelines" },
  ]);

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <SiteHeader session={session} />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 space-y-6 focus:outline-none"
      >
        <Breadcrumbs
          items={[
            { name: "Home", path: "/" },
            { name: "Eligibility & Guidelines" },
          ]}
        />

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Product Eligibility &amp; Community Guidelines
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            NaijaLaunches is a discovery and launch platform for genuine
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

        <Card className="p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            4. Product Verification &amp; Ownership
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Listings displaying the{" "}
            <strong className="text-ink">Verified Nigerian Product</strong>{" "}
            badge have been reviewed by our moderation team to confirm an
            authentic Nigerian founder or builder connection and a working
            official website. Verification confirms eligibility and identity
            claims—it is not a paid endorsement, financial guarantee, or security
            audit.
          </p>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-ink">
            5. Editorial &amp; Moderation Standards
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink-muted">
            <li>
              Every product submission enters a moderation queue before
              publication; draft, pending, and rejected submissions are never
              indexed publicly.
            </li>
            <li>
              Standard listings and launches are free. Any future paid featured
              placements will be clearly labeled.
            </li>
            <li>
              Moderators may edit minor formatting issues, request
              clarification, or unpublish listings that become inactive,
              misleading, or unsafe.
            </li>
          </ul>
        </Card>

        <Card id="report" className="p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-ink">
            6. Report a Listing or Broken Link
          </h2>
          <p className="text-sm text-ink-muted">
            If you notice a broken website link, inaccurate metadata, or an
            impersonated listing, click the{" "}
            <strong className="text-ink">Report</strong> link on that
            product&apos;s page to open the pre-filled report form here.
          </p>

          {reportedProduct ? (
            <ReportListingForm
              productId={reportedProduct.id}
              productName={reportedProduct.name}
              productSlug={reportedProduct.slug}
              isAuthenticated={Boolean(session)}
            />
          ) : (
            <p className="text-xs text-ink-muted">
              Browse{" "}
              <Link
                href="/explore"
                className="font-semibold text-emerald-deep hover:underline"
              >
                Explore Directory
              </Link>{" "}
              to select a product, or visit our{" "}
              <Link
                href="/contact"
                className="font-semibold text-emerald-deep hover:underline"
              >
                Contact &amp; Support
              </Link>{" "}
              page.
            </p>
          )}
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
