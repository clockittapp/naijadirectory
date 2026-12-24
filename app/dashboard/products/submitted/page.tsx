import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Home, Plus } from "lucide-react";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { getUserNotifications } from "@/modules/notifications/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Product Submitted",
  robots: {
    index: false,
    follow: false,
  },
};

interface SubmittedPageProps {
  searchParams: Promise<{
    type?: string;
    name?: string;
    warning?: string;
  }>;
}

export default async function ProductSubmittedPage({
  searchParams,
}: SubmittedPageProps) {
  const [session, params] = await Promise.all([
    requireAuthenticatedSession(),
    searchParams,
  ]);

  const notifications = await getUserNotifications(session.userId);
  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const isCommunity = params.type === "community";
  const productName = params.name?.trim();
  const warning = params.warning?.trim();

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <SiteHeader session={session} unreadCount={unreadCount} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6 flex items-center"
      >
        <Card className="w-full p-6 sm:p-8 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-soft border border-emerald-border text-emerald-deep">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              Congratulations! Your product has been submitted.
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed max-w-lg mx-auto">
              {isCommunity ? (
                <>
                  Thank you for recommending{" "}
                  {productName ? (
                    <span className="font-semibold text-ink">{productName}</span>
                  ) : (
                    "this product"
                  )}
                  . Your community suggestion is now in our moderation queue for
                  free review.
                </>
              ) : (
                <>
                  {productName ? (
                    <>
                      <span className="font-semibold text-ink">{productName}</span>{" "}
                      has been received and is now in our moderation queue for
                      free review.
                    </>
                  ) : (
                    "Your product has been received and is now in our moderation queue for free review."
                  )}
                </>
              )}
            </p>
          </div>

          {warning && (
            <div
              role="status"
              className="rounded-2xl border border-border-subtle bg-surface-muted px-4 py-3 text-xs text-ink text-left"
            >
              {warning}
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-emerald-deep px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-forest transition-colors"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Go to Homepage
            </Link>

            <Link
              href="/dashboard/products/new"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-border-subtle bg-surface px-6 py-2.5 text-sm font-semibold text-ink hover:bg-surface-muted transition-colors"
            >
              <Plus className="h-4 w-4 text-emerald-deep" aria-hidden="true" />
              Submit Another Product
            </Link>
          </div>

          <div className="pt-2 border-t border-border-subtle">
            <Link
              href="/dashboard/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-deep hover:underline"
            >
              View submission status
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
