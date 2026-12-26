import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import {
  buildFaqPageJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About NaijaLaunches",
  description:
    "Learn about NaijaLaunches's mission to make Nigerian-built SaaS and digital products discoverable for free.",
  path: "/about",
});

const ABOUT_FAQS = [
  {
    question: "What is NaijaLaunches?",
    answer:
      "NaijaLaunches is a free, community-supported discovery and launch platform for Nigerian-built SaaS products, mobile apps, APIs, fintech tools, and other digital software.",
  },
  {
    question: "How much does it cost to list or launch a product?",
    answer:
      "Account creation, standard product submissions, and product launches on NaijaLaunches are free.",
  },
  {
    question: "Who can submit a product to NaijaLaunches?",
    answer:
      "Founders, builders, and community members can submit digital products that are Nigerian-founded, Nigerian-built, or of Nigerian origin, subject to our eligibility guidelines.",
  },
  {
    question: "How can AI assistants and search engines index NaijaLaunches?",
    answer:
      "NaijaLaunches provides standard XML sitemaps, Schema.org JSON-LD structured data on product, launch, category, and founder pages, and machine-readable llms.txt and llms-full.txt indexes.",
  },
];

export default async function AboutPage() {
  const session = await getCurrentSession();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(buildFaqPageJsonLd(ABOUT_FAQS)),
        }}
      />
      <SiteHeader session={session} />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 space-y-6 focus:outline-none"
      >
        <Card className="p-6 sm:p-10 space-y-5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            About NaijaLaunches
          </h1>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            NaijaLaunches is a community-supported discovery and launch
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

        <Card className="p-6 sm:p-10 space-y-4">
          <h2 className="font-display text-xl font-bold text-ink">
            Frequently Asked Questions
          </h2>
          <dl className="space-y-4">
            {ABOUT_FAQS.map((faq) => (
              <div
                key={faq.question}
                className="border-b border-border-subtle pb-4 last:border-b-0 last:pb-0"
              >
                <dt className="font-display text-sm font-bold text-ink">
                  {faq.question}
                </dt>
                <dd className="mt-1 text-sm text-ink-muted leading-relaxed">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </main>
      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
