import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getOwnedProductsForFounder } from "@/modules/founders/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { Card } from "@/components/ui/card";
import { LaunchSubmissionForm } from "@/components/forms/launch-submission-form";

export default async function NewLaunchPage() {
  const session = await requireAuthenticatedSession();
  const ownedProducts = await getOwnedProductsForFounder(session.userId);

  return (
    <div className="min-h-screen bg-canvas">
      <SiteHeader session={session} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/dashboard/launches"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          My Launches
        </Link>

        <h1 className="font-display text-2xl font-bold text-ink">
          Submit a Product Launch
        </h1>
        <p className="mt-1 text-sm text-ink-muted mb-6">
          Introduce a new product or major release to the Nigerian builder
          community for free.
        </p>

        {ownedProducts.length === 0 ? (
          <Card className="p-8 text-center">
            <h2 className="font-display text-lg font-semibold text-ink">
              Publish a product first
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              You need at least one approved, owned product before creating a
              launch.
            </p>
            <Link
              href="/dashboard/products/new"
              className="mt-5 inline-flex rounded-xl bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest"
            >
              Submit a Product (Free)
            </Link>
          </Card>
        ) : (
          <LaunchSubmissionForm products={ownedProducts} />
        )}
      </main>
      <MobileBottomNav />
    </div>
  );
}
