import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getActiveCategories } from "@/modules/products/queries";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { ProductSubmissionTabs } from "@/components/forms/product-submission-tabs";

export default async function NewProductPage() {
  const [session, categories] = await Promise.all([
    requireAuthenticatedSession(),
    getActiveCategories(),
  ]);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-3xl px-4 py-8 sm:px-6 focus:outline-none"
      >
        <Link
          href="/dashboard/products"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          My Submissions
        </Link>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
          Submit a Nigerian Digital Product
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted mb-6">
          Get your SaaS, app, API, or digital tool reviewed and published for
          free.{" "}
          <Link
            href="/mcp"
            className="font-medium text-emerald-deep hover:underline"
          >
            Prefer submitting via an AI assistant? Read the MCP guide.
          </Link>
        </p>

        <ProductSubmissionTabs categories={categories} />
      </main>
      <MobileBottomNav />
    </div>
  );
}
