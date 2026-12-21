import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getUserNotifications } from "@/modules/notifications/service";
import { getPublishedBlogPosts } from "@/modules/blog/service";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { ScrollToTopButton } from "@/components/layout/scroll-to-top-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Blog — Nigerian Tech Startups & Digital Product Guides",
  description:
    "Editorial guides, startup spotlights, and insights on Nigerian tech startups, fintech infrastructure, SaaS platforms, and locally built digital products.",
  path: "/blog",
  keywords: [
    "Nigerian tech startups",
    "Nigerian digital products",
    "Nigerian tech blog",
    "NaijaDirectory blog",
  ],
});

function formatDate(dateString: string) {
  return new Date(`${dateString}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default async function BlogIndexPage() {
  const session = await getCurrentSession();
  const unreadCount = session
    ? (await getUserNotifications(session.userId)).filter((n) => !n.read_at)
        .length
    : 0;
  const posts = await getPublishedBlogPosts();

  const structuredData = [
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
    ]),
    buildItemListJsonLd({
      name: "NaijaDirectory Blog Articles",
      description:
        "Editorial guides and spotlights on Nigerian tech startups and digital products.",
      path: "/blog",
      items: posts.map((post) => ({
        name: post.title,
        path: `/blog/${post.slug}`,
        description: post.metaDescription,
      })),
    }),
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <SiteHeader session={session} unreadCount={unreadCount} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 space-y-8"
      >
        <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="hover:text-ink transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-ink">Blog</li>
          </ol>
        </nav>

        <header className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-border bg-emerald-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-deep">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Editorial
          </span>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            NaijaDirectory Blog
          </h1>
          <p className="text-sm text-ink-muted sm:text-base leading-relaxed">
            Guides, ecosystem spotlights, and practical overviews of Nigerian
            tech startups and locally built digital products.
          </p>
        </header>

        <section aria-label="Published articles" className="grid gap-6">
          {posts.map((post) => (
            <Card
              key={post.slug}
              className="overflow-hidden hover:border-emerald-deep/40 transition-colors"
            >
              <Link
                href={`/blog/${post.slug}`}
                className="grid grid-cols-1 md:grid-cols-12"
              >
                <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-border-subtle bg-surface-muted">
                  <Image
                    src={post.coverImage.src}
                    alt={post.coverImage.alt}
                    width={post.coverImage.width}
                    height={post.coverImage.height}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <Badge variant="emerald">{post.category}</Badge>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <time dateTime={post.publishedAt}>
                          {formatDate(post.publishedAt)}
                        </time>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {post.readingTimeMinutes} min read
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-bold text-ink leading-snug">
                      {post.title}
                    </h2>

                    <p className="text-sm text-ink-muted leading-relaxed">
                      {post.metaDescription}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border-subtle text-xs">
                    <span className="font-medium text-ink-muted">
                      By {post.author}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-deep">
                      Read article
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            </Card>
          ))}
        </section>
      </main>

      <SiteFooter />
      <MobileBottomNav />
      <ScrollToTopButton />
    </div>
  );
}
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock } from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getUserNotifications } from "@/modules/notifications/service";
import { getAllBlogPosts } from "@/modules/blog/posts";
import {
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { ScrollToTopButton } from "@/components/layout/scroll-to-top-button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = buildPageMetadata({
  title: "Blog — Nigerian Tech Startups & Digital Product Guides",
  description:
    "Editorial guides, startup spotlights, and insights on Nigerian tech startups, fintech infrastructure, SaaS platforms, and locally built digital products.",
  path: "/blog",
  keywords: [
    "Nigerian tech startups",
    "Nigerian digital products",
    "Nigerian tech blog",
    "NaijaDirectory blog",
  ],
});

function formatDate(dateString: string) {
  return new Date(`${dateString}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default async function BlogIndexPage() {
  const session = await getCurrentSession();
  const unreadCount = session
    ? (await getUserNotifications(session.userId)).filter((n) => !n.read_at)
        .length
    : 0;
  const posts = getAllBlogPosts();

  const structuredData = [
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
    ]),
    buildItemListJsonLd({
      name: "NaijaDirectory Blog Articles",
      description:
        "Editorial guides and spotlights on Nigerian tech startups and digital products.",
      path: "/blog",
      items: posts.map((post) => ({
        name: post.title,
        path: `/blog/${post.slug}`,
        description: post.metaDescription,
      })),
    }),
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <SiteHeader session={session} unreadCount={unreadCount} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 space-y-8"
      >
        <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="hover:text-ink transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="font-semibold text-ink">Blog</li>
          </ol>
        </nav>

        <header className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-border bg-emerald-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-deep">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Editorial
          </span>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            NaijaDirectory Blog
          </h1>
          <p className="text-sm text-ink-muted sm:text-base leading-relaxed">
            Guides, ecosystem spotlights, and practical overviews of Nigerian
            tech startups and locally built digital products.
          </p>
        </header>

        <section aria-label="Published articles" className="grid gap-6">
          {posts.map((post) => (
            <Card
              key={post.slug}
              className="overflow-hidden hover:border-emerald-deep/40 transition-colors"
            >
              <Link
                href={`/blog/${post.slug}`}
                className="grid grid-cols-1 md:grid-cols-12"
              >
                <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-border-subtle bg-surface-muted">
                  <Image
                    src={post.coverImage.src}
                    alt={post.coverImage.alt}
                    width={post.coverImage.width}
                    height={post.coverImage.height}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                      <Badge variant="emerald">{post.category}</Badge>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <time dateTime={post.publishedAt}>
                          {formatDate(post.publishedAt)}
                        </time>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {post.readingTimeMinutes} min read
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-bold text-ink leading-snug">
                      {post.title}
                    </h2>

                    <p className="text-sm text-ink-muted leading-relaxed">
                      {post.metaDescription}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border-subtle text-xs">
                    <span className="font-medium text-ink-muted">
                      By {post.author}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-deep">
                      Read article
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            </Card>
          ))}
        </section>
      </main>

      <SiteFooter />
      <MobileBottomNav />
      <ScrollToTopButton />
    </div>
  );
}

