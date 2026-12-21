import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentSession } from "@/modules/authentication/service";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { CookiePreferencesControl } from "@/components/privacy/cookie-preferences-control";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Cookie Policy",
  description:
    "Transparent details on essential cookies and optional analytics storage used by NaijaDirectory.",
  path: "/cookies",
});

export default async function CookiesPage() {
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
            Cookie Policy
          </h1>
          <p className="text-sm text-ink-muted">
            Effective Date: December 19, 2026
          </p>
        </header>

        <CookiePreferencesControl />

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="font-display text-xl font-bold text-ink">
            1. Essential Cookies &amp; Storage (Always Active)
          </h2>
          <p className="text-ink-muted">
            These are strictly necessary for authentication and remembering your
            privacy choice:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-ink-muted">
            <li>
              <code className="font-mono text-xs text-ink">sb-*</code> —
              Supabase authentication session cookies to keep you signed in
              securely.
            </li>
            <li>
              <code className="font-mono text-xs text-ink">
                nd_cookie_consent
              </code>{" "}
              — LocalStorage key storing whether you accepted or declined
              optional analytics.
            </li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed">
          <h2 className="font-display text-xl font-bold text-ink">
            2. Optional Analytics Storage (Consent Required)
          </h2>
          <p className="text-ink-muted">
            Only created if you click &ldquo;Accept Analytics&rdquo;. Declining
            immediately clears these keys and disables analytics tracking:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-ink-muted">
            <li>
              <code className="font-mono text-xs text-ink">
                nd_analytics_distinct_id
              </code>{" "}
              — Random anonymous browser identifier (no email or name).
            </li>
            <li>
              <code className="font-mono text-xs text-ink">
                nd_analytics_session_id
              </code>{" "}
              — Temporary session identifier cleared when your browser tab
              closes.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-sm text-ink-muted">
          <p>
            For details on how we handle personal data or to request deletion,
            visit our{" "}
            <Link
              href="/privacy"
              className="font-semibold text-emerald-deep underline"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
