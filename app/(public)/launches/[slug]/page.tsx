import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  MessageSquare,
  Rocket,
} from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getLaunchBySlug } from "@/modules/launches/service";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ProductLogo } from "@/components/ui/product-logo";
import { LaunchVoteButton } from "@/components/launches/launch-vote-button";
import { LaunchCommentForm } from "@/components/launches/launch-comment-form";
import {
  buildBreadcrumbJsonLd,
  buildLaunchArticleJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

interface LaunchDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: LaunchDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { launch } = await getLaunchBySlug(slug);
  if (!launch) {
    return {
      title: "Launch Not Found",
      robots: { index: false, follow: false },
    };
  }
  return buildPageMetadata({
    title: `${launch.title} — ${launch.product.name} Launch`,
    description: launch.description.slice(0, 155),
    path: `/launches/${launch.slug}`,
    type: "article",
  });
}

export default async function LaunchDetailPage({
  params,
}: LaunchDetailPageProps) {
  const { slug } = await params;
  const [session, { launch, comments }] = await Promise.all([
    getCurrentSession(),
    getLaunchBySlug(slug),
  ]);

  if (!launch) {
    notFound();
  }

  const structuredData = [
    buildLaunchArticleJsonLd(launch, comments.length),
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Launches", path: "/launches" },
      { name: launch.title, path: `/launches/${launch.slug}` },
    ]),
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
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 space-y-6 focus:outline-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Breadcrumbs
            items={[
              { name: "Home", path: "/" },
              { name: "Launches", path: "/launches" },
              { name: launch.title },
            ]}
          />
          <Link
            href="/launches"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Launches
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <ProductLogo
                src={launch.product.logo_url}
                name={`${launch.product.name} logo`}
                size="lg"
                rounded="xl"
                className="h-14 w-14 rounded-2xl"
              />

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="dark" className="gap-1">
                    <Rocket className="h-3 w-3" />
                    Launch
                  </Badge>
                  <Badge variant="emerald">{launch.product.category_name}</Badge>
                  {launch.launch_date && (
                    <span className="text-xs text-ink-muted">
                      {launch.launch_date}
                    </span>
                  )}
                </div>

                <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-ink">
                  {launch.title}
                </h1>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed whitespace-pre-line">
                  {launch.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <a
                    href={launch.product.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-deep transition-colors"
                  >
                    Visit {launch.product.name}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <Link
                    href={`/products/${launch.product.slug}`}
                    className="inline-flex items-center rounded-xl border border-border-subtle bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:bg-surface-muted"
                  >
                    View Product Page
                  </Link>
                </div>
              </div>
            </div>

            <LaunchVoteButton
              launchId={launch.id}
              slug={launch.slug}
              initialCount={launch.vote_count}
              isAuthenticated={Boolean(session)}
            />
          </div>
        </Card>

        {/* Discussion & Comments */}
        <Card className="p-6">
          <h2 className="font-display text-lg font-bold text-ink flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-deep" />
            Launch Discussion ({comments.length})
          </h2>

          {session ? (
            <LaunchCommentForm launchId={launch.id} slug={launch.slug} />
          ) : (
            <p className="mt-3 text-xs text-ink-muted">
              <Link
                href="/auth/sign-in"
                className="font-semibold text-emerald-deep hover:underline"
              >
                Sign in
              </Link>{" "}
              to upvote this launch and join the discussion.
            </p>
          )}

          <div className="mt-6 space-y-3">
            {comments.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No comments yet. Be the first to share feedback.
              </p>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-xl border border-border-subtle bg-canvas p-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-ink">
                      {comment.author?.display_name ?? "Member"}{" "}
                      <span className="font-mono font-normal text-ink-muted">
                        @{comment.author?.username ?? "user"}
                      </span>
                    </span>
                    <span className="text-ink-muted">
                      {new Date(comment.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-ink leading-relaxed">
                    {comment.body}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </main>

      <SiteFooter />
      <MobileBottomNav />
    </div>
  );
}
