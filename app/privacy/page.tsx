import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { DataDeletionForm } from "@/components/privacy/data-deletion-form";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "How NaijaLaunches collects, uses, minimizes, and deletes personal data.",
  path: "/privacy",
});

export default async function PrivacyPage() {
  const session = await getCurrentSession();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 space-y-8"
      >
        <header className="space-y-2 border-b border-border-subtle pb-6">
          <h1 className="font-display text-3xl font-bold text-ink">
            Privacy Policy
          </h1>
          <p className="text-sm text-ink-muted">
            Effective Date: December 19, 2026
          </p>
        </header>

        <section className="space-y-3 text-sm text-ink leading-relaxed">
          <h2 className="font-display text-xl font-bold text-ink">
            1. Data Minimization Principle
          </h2>
          <p className="text-ink-muted">
            NaijaLaunches collects only the minimum information required to
            operate the directory, authenticate accounts, and publish
            founder-submitted product listings. We do not sell personal data,
            run third-party ad trackers, or attach your email address to
            analytics events.
          </p>
        </section>

        <section className="space-y-3 text-sm text-ink leading-relaxed">
          <h2 className="font-display text-xl font-bold text-ink">
            2. Information We Collect
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-ink-muted">
            <li>
              <strong className="text-ink">Account Data:</strong> Email address
              and display name when you sign up via Supabase Authentication.
            </li>
            <li>
              <strong className="text-ink">Directory Submissions:</strong>{" "}
              Product details, categories, links, and reviews you intentionally
              submit for public listing.
            </li>
            <li>
              <strong className="text-ink">Optional Analytics (Consent-Only):</strong>{" "}
              Anonymous pageview and product interaction events stored in our
              Supabase PostgreSQL database only after you click &ldquo;Accept
              Analytics&rdquo; in our{" "}
              <Link
                href="/cookies"
                className="font-semibold text-emerald-deep underline"
              >
                Cookie Settings
              </Link>
              .
            </li>
          </ul>
        </section>

        <section className="space-y-3 text-sm text-ink leading-relaxed">
          <h2 className="font-display text-xl font-bold text-ink">
            3. Third-Party SDK &amp; Subprocessor Audit
          </h2>
          <p className="text-ink-muted">
            We keep our external dependencies minimal and transparent:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-ink-muted">
            <li>
              <strong className="text-ink">Supabase (`@supabase/ssr`, `@supabase/supabase-js`):</strong>{" "}
              Authentication, PostgreSQL database, Row Level Security, and
              first-party analytics storage.
            </li>
            <li>
              <strong className="text-ink">PostHog &amp; Google Analytics 4 (Optional, Consent-Only):</strong>{" "}
              Only receive consented, non-PII event metadata (with IP
              anonymization enabled for GA4) if configured by the site operator
              and accepted in your Cookie Settings.
            </li>
            <li>
              <strong className="text-ink">No Ad Networks or Social Pixels:</strong>{" "}
              We do not embed advertising SDKs, fingerprinting scripts, or
              cross-site tracking pixels.
            </li>
          </ul>
        </section>

        <section id="delete-data" className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <h2
              id="delete-data-heading"
              className="font-display text-xl font-bold text-ink"
            >
              4. Request Data Deletion
            </h2>
            <p className="text-sm text-ink-muted">
              You have the right to request deletion of your account and
              associated personal data at any time. Submit your request below
              and we will process it within 30 days.
            </p>
          </div>

          <DataDeletionForm />
        </section>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
