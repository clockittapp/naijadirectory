import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  List,
  Plus,
  User,
} from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getUserNotifications } from "@/modules/notifications/service";
import {
  getPublishedBlogPostBySlug,
  getRelatedPublishedBlogPosts,
} from "@/modules/blog/service";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildFaqPageJsonLd,
  SITE_NAME,
  serializeJsonLd,
} from "@/lib/seo";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { ScrollToTopButton } from "@/components/layout/scroll-to-top-button";
import { ShareArticleBar } from "@/components/blog/share-article-bar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface BlogArticlePageProps {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: BlogArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);
  if (!post) {
    return {
      title: "Article Not Found",
      robots: { index: false, follow: false },
    };
  }

  const canonical = buildCanonicalUrl(`/blog/${post.slug}`);
  const imageUrl = buildCanonicalUrl(post.coverImage.src);
  const fullTitle = `${post.seoTitle} | ${SITE_NAME}`;

  return {
    title: post.seoTitle,
    description: post.metaDescription,
    keywords: post.keywords,
    authors: [{ name: post.author }],
    alternates: {
      canonical,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },
    openGraph: {
      title: fullTitle,
      description: post.metaDescription,
      url: canonical,
      siteName: SITE_NAME,
      locale: "en_NG",
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
      authors: [post.author],
      section: post.category,
      tags: post.keywords,
      images: [
        {
          url: imageUrl,
          width: post.coverImage.width,
          height: post.coverImage.height,
          alt: post.coverImage.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: post.metaDescription,
      images: [imageUrl],
    },
  };
}

function formatDate(dateString: string) {
  return new Date(`${dateString}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default async function BlogArticlePage({ params }: BlogArticlePageProps) {
  const { slug } = await params;
  const post = await getPublishedBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const session = await getCurrentSession();
  const unreadCount = session
    ? (await getUserNotifications(session.userId)).filter((n) => !n.read_at)
        .length
    : 0;
  const relatedPosts = await getRelatedPublishedBlogPosts(post.slug, 3);
  const articlePath = `/blog/${post.slug}`;
  const canonicalUrl = buildCanonicalUrl(articlePath);

  const tocItems = [
    ...post.companies.map((c) => ({
      id: c.id,
      label: `${c.rank}. ${c.name}`,
    })),
    ...post.sections.map((s) => ({
      id: s.id,
      label: s.heading,
    })),
    ...(post.faqs.length > 0
      ? [{ id: "faqs", label: "Frequently Asked Questions" }]
      : []),
  ];

  const wordCount = [
    post.title,
    ...post.introParagraphs,
    ...post.companies.flatMap((c) => [c.name, c.categoryLabel, ...c.paragraphs]),
    ...post.sections.flatMap((s) => [
      s.heading,
      ...(s.paragraphs ?? []),
      ...(s.numberedPoints?.flatMap((p) => [p.title, p.body]) ?? []),
      s.ctaText ?? "",
    ]),
    ...post.faqs.flatMap((f) => [f.question, f.answer]),
    post.editorialNote,
  ]
    .join(" ")
    .trim()
    .split(/\s+/).length;

  const structuredData = [
    buildBlogPostingJsonLd({
      headline: post.title,
      description: post.metaDescription,
      path: articlePath,
      imagePath: post.coverImage.src,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt ?? post.publishedAt,
      authorName: post.author,
      category: post.category,
      keywords: post.keywords,
      wordCount,
    }),
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      { name: post.title, path: articlePath },
    ]),
    ...(post.faqs.length > 0 ? [buildFaqPageJsonLd(post.faqs)] : []),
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
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6"
      >
        {/* Breadcrumbs & Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-ink transition-colors">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/blog" className="hover:text-ink transition-colors">
                  Blog
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-ink truncate max-w-[240px] sm:max-w-md">
                {post.title}
              </li>
            </ol>
          </nav>

          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-deep hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Blog
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Article Column */}
          <article className="lg:col-span-8 space-y-8">
            <header className="space-y-5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-muted">
                <Badge variant="emerald">{post.category}</Badge>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <time dateTime={post.publishedAt}>
                    {formatDate(post.publishedAt)}
                  </time>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  {post.author}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {post.readingTimeMinutes} min read
                </span>
              </div>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl leading-[1.15]">
                {post.title}
              </h1>

              <figure className="overflow-hidden rounded-2xl border border-border-subtle bg-surface">
                <Image
                  src={post.coverImage.src}
                  alt={post.coverImage.alt}
                  width={post.coverImage.width}
                  height={post.coverImage.height}
                  priority
                  unoptimized
                  className="w-full h-auto object-cover"
                />
              </figure>

              <ShareArticleBar title={post.title} url={canonicalUrl} />
            </header>

            {/* Mobile / Tablet Table of Contents */}
            <nav
              aria-label="Table of contents"
              className="lg:hidden rounded-2xl border border-border-subtle bg-surface p-4"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
                <List className="h-3.5 w-3.5 text-emerald-deep" aria-hidden="true" />
                Table of Contents
              </div>
              <ol className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {tocItems.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="block rounded-lg px-2 py-1 text-ink-muted hover:bg-surface-muted hover:text-emerald-deep transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            {/* Introduction */}
            <section className="space-y-4 text-base text-ink leading-relaxed">
              {post.introParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </section>

            {/* 10 Company Profiles */}
            <div className="space-y-8">
              {post.companies.map((company) => (
                <section
                  key={company.id}
                  id={company.id}
                  className="scroll-mt-24 rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between border-b border-border-subtle pb-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
                        {company.rank}. {company.name}
                      </h2>
                      <p className="mt-1 text-xs font-semibold text-emerald-deep">
                        Category: {company.categoryLabel}
                      </p>
                    </div>

                    <a
                      href={company.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border-subtle bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-emerald-deep/40 hover:text-emerald-deep transition-colors w-fit"
                    >
                      {company.websiteUrl.replace(/^https?:\/\//, "")}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>

                  <div className="space-y-3 text-sm sm:text-base text-ink leading-relaxed">
                    {company.paragraphs.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>

                  {(company.internalProductPath || company.internalCategoryPath) && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-subtle text-xs">
                      {company.internalProductPath && (
                        <Link
                          href={company.internalProductPath}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-soft border border-emerald-border px-3 py-1 font-semibold text-emerald-deep hover:bg-emerald-soft/80 transition-colors"
                        >
                          View {company.name} on NaijaDirectory
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      )}
                      {company.internalCategoryPath && company.internalCategoryLabel && (
                        <Link
                          href={company.internalCategoryPath}
                          className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-canvas px-3 py-1 font-medium text-ink-muted hover:text-ink transition-colors"
                        >
                          Browse {company.internalCategoryLabel}
                        </Link>
                      )}
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* Editorial Sections */}
            {post.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 space-y-4"
              >
                <h2 className="font-display text-2xl font-bold text-ink">
                  {section.heading}
                </h2>

                {section.paragraphs?.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-base text-ink leading-relaxed"
                  >
                    {paragraph}
                  </p>
                ))}

                {section.numberedPoints && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {section.numberedPoints.map((point) => (
                      <div
                        key={point.title}
                        className="rounded-2xl border border-border-subtle bg-surface p-4 space-y-1.5"
                      >
                        <h3 className="font-display text-sm font-bold text-ink">
                          {point.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                          {point.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {section.ctaText && (
                  <Card className="border-emerald-border bg-emerald-soft p-5 sm:p-6 space-y-4">
                    <p className="text-sm sm:text-base font-medium text-ink leading-relaxed">
                      {section.ctaText}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href="/explore"
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-deep px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
                      >
                        Explore Directory
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/dashboard/products/new"
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-border bg-surface px-5 py-2.5 text-xs font-semibold text-emerald-deep hover:bg-surface-muted transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Submit Your Product
                      </Link>
                    </div>
                  </Card>
                )}
              </section>
            ))}

            {/* Frequently Asked Questions */}
            {post.faqs.length > 0 && (
              <section id="faqs" className="scroll-mt-24 space-y-4 pt-2">
                <h2 className="font-display text-2xl font-bold text-ink">
                  Frequently Asked Questions
                </h2>
                <div className="space-y-3">
                  {post.faqs.map((faq) => (
                    <div
                      key={faq.question}
                      className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-2"
                    >
                      <h3 className="font-display text-base font-bold text-ink">
                        {faq.question}
                      </h3>
                      <p className="text-sm text-ink-muted leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Editorial Note */}
            {post.editorialNote && (
              <p className="border-t border-border-subtle pt-4 text-xs italic text-ink-muted">
                {post.editorialNote}
              </p>
            )}

            {/* Bottom Share & Back to Blog */}
            <div className="space-y-4">
              <ShareArticleBar title={post.title} url={canonicalUrl} />
              <div className="flex items-center justify-between">
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-deep hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to all blog articles
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
                >
                  Browse directory
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {relatedPosts.length > 0 && (
              <section
                aria-label="Related articles"
                className="space-y-4 pt-4 border-t border-border-subtle"
              >
                <h2 className="font-display text-xl font-bold text-ink">
                  Related Articles
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {relatedPosts.map((related) => (
                    <Link
                      key={related.slug}
                      href={`/blog/${related.slug}`}
                      className="rounded-2xl border border-border-subtle bg-surface p-4 hover:border-emerald-deep/40 transition-colors"
                    >
                      <Badge variant="emerald">{related.category}</Badge>
                      <h3 className="mt-2 font-display text-sm font-bold text-ink">
                        {related.title}
                      </h3>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </article>

          {/* Desktop Sticky Table of Contents Sidebar */}
          <aside className="hidden lg:block lg:col-span-4">
            <div className="sticky top-24 space-y-4">
              <nav
                aria-label="Table of contents"
                className="rounded-2xl border border-border-subtle bg-surface p-5"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted mb-3">
                  <List
                    className="h-3.5 w-3.5 text-emerald-deep"
                    aria-hidden="true"
                  />
                  Table of Contents
                </div>
                <ol className="space-y-1.5 text-xs">
                  {tocItems.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="block rounded-lg px-2.5 py-1.5 text-ink-muted hover:bg-surface-muted hover:text-emerald-deep transition-colors"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>

              <Card className="p-5 space-y-3 bg-emerald-soft/60 border-emerald-border">
                <h2 className="font-display text-sm font-bold text-ink">
                  Building a Nigerian Digital Product?
                </h2>
                <p className="text-xs text-ink-muted leading-relaxed">
                  List your SaaS, API, or app on NaijaDirectory for free and
                  reach early adopters across Nigeria.
                </p>
                <Link
                  href="/dashboard/products/new"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Submit Your Product
                </Link>
              </Card>
            </div>
          </aside>
        </div>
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
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  List,
  Plus,
  User,
} from "lucide-react";
import { getCurrentSession } from "@/modules/authentication/service";
import { getUserNotifications } from "@/modules/notifications/service";
import {
  BLOG_POSTS,
  getBlogPostBySlug,
  getRelatedBlogPosts,
} from "@/modules/blog/posts";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildFaqPageJsonLd,
  SITE_NAME,
  serializeJsonLd,
} from "@/lib/seo";
import { SiteHeader } from "@/components/layout/site-header";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { ScrollToTopButton } from "@/components/layout/scroll-to-top-button";
import { ShareArticleBar } from "@/components/blog/share-article-bar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface BlogArticlePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: BlogArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    return {
      title: "Article Not Found",
      robots: { index: false, follow: false },
    };
  }

  const canonical = buildCanonicalUrl(`/blog/${post.slug}`);
  const imageUrl = buildCanonicalUrl(post.coverImage.src);
  const fullTitle = `${post.seoTitle} | ${SITE_NAME}`;

  return {
    title: post.seoTitle,
    description: post.metaDescription,
    keywords: post.keywords,
    authors: [{ name: post.author }],
    alternates: {
      canonical,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },
    openGraph: {
      title: fullTitle,
      description: post.metaDescription,
      url: canonical,
      siteName: SITE_NAME,
      locale: "en_NG",
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
      authors: [post.author],
      section: post.category,
      tags: post.keywords,
      images: [
        {
          url: imageUrl,
          width: post.coverImage.width,
          height: post.coverImage.height,
          alt: post.coverImage.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: post.metaDescription,
      images: [imageUrl],
    },
  };
}

function formatDate(dateString: string) {
  return new Date(`${dateString}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default async function BlogArticlePage({ params }: BlogArticlePageProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const session = await getCurrentSession();
  const unreadCount = session
    ? (await getUserNotifications(session.userId)).filter((n) => !n.read_at)
        .length
    : 0;
  const relatedPosts = getRelatedBlogPosts(post.slug, 3);
  const articlePath = `/blog/${post.slug}`;
  const canonicalUrl = buildCanonicalUrl(articlePath);

  const tocItems = [
    ...post.companies.map((c) => ({
      id: c.id,
      label: `${c.rank}. ${c.name}`,
    })),
    ...post.sections.map((s) => ({
      id: s.id,
      label: s.heading,
    })),
    { id: "faqs", label: "Frequently Asked Questions" },
  ];

  const wordCount = [
    post.title,
    ...post.introParagraphs,
    ...post.companies.flatMap((c) => [c.name, c.categoryLabel, ...c.paragraphs]),
    ...post.sections.flatMap((s) => [
      s.heading,
      ...(s.paragraphs ?? []),
      ...(s.numberedPoints?.flatMap((p) => [p.title, p.body]) ?? []),
      s.ctaText ?? "",
    ]),
    ...post.faqs.flatMap((f) => [f.question, f.answer]),
    post.editorialNote,
  ]
    .join(" ")
    .trim()
    .split(/\s+/).length;

  const structuredData = [
    buildBlogPostingJsonLd({
      headline: post.title,
      description: post.metaDescription,
      path: articlePath,
      imagePath: post.coverImage.src,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt ?? post.publishedAt,
      authorName: post.author,
      category: post.category,
      keywords: post.keywords,
      wordCount,
    }),
    buildBreadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      { name: post.title, path: articlePath },
    ]),
    buildFaqPageJsonLd(post.faqs),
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
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6"
      >
        {/* Breadcrumbs & Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-ink transition-colors">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/blog" className="hover:text-ink transition-colors">
                  Blog
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-ink truncate max-w-[240px] sm:max-w-md">
                {post.title}
              </li>
            </ol>
          </nav>

          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-deep hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Blog
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Article Column */}
          <article className="lg:col-span-8 space-y-8">
            <header className="space-y-5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-muted">
                <Badge variant="emerald">{post.category}</Badge>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <time dateTime={post.publishedAt}>
                    {formatDate(post.publishedAt)}
                  </time>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  {post.author}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {post.readingTimeMinutes} min read
                </span>
              </div>

              <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl leading-[1.15]">
                {post.title}
              </h1>

              <figure className="overflow-hidden rounded-2xl border border-border-subtle bg-surface">
                <Image
                  src={post.coverImage.src}
                  alt={post.coverImage.alt}
                  width={post.coverImage.width}
                  height={post.coverImage.height}
                  priority
                  unoptimized
                  className="w-full h-auto object-cover"
                />
              </figure>

              <ShareArticleBar title={post.title} url={canonicalUrl} />
            </header>

            {/* Mobile / Tablet Table of Contents */}
            <nav
              aria-label="Table of contents"
              className="lg:hidden rounded-2xl border border-border-subtle bg-surface p-4"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">
                <List className="h-3.5 w-3.5 text-emerald-deep" aria-hidden="true" />
                Table of Contents
              </div>
              <ol className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {tocItems.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="block rounded-lg px-2 py-1 text-ink-muted hover:bg-surface-muted hover:text-emerald-deep transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            {/* Introduction */}
            <section className="space-y-4 text-base text-ink leading-relaxed">
              {post.introParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </section>

            {/* 10 Company Profiles */}
            <div className="space-y-8">
              {post.companies.map((company) => (
                <section
                  key={company.id}
                  id={company.id}
                  className="scroll-mt-24 rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between border-b border-border-subtle pb-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
                        {company.rank}. {company.name}
                      </h2>
                      <p className="mt-1 text-xs font-semibold text-emerald-deep">
                        Category: {company.categoryLabel}
                      </p>
                    </div>

                    <a
                      href={company.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border-subtle bg-canvas px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-emerald-deep/40 hover:text-emerald-deep transition-colors w-fit"
                    >
                      {company.websiteUrl.replace(/^https?:\/\//, "")}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>

                  <div className="space-y-3 text-sm sm:text-base text-ink leading-relaxed">
                    {company.paragraphs.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>

                  {(company.internalProductPath || company.internalCategoryPath) && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-subtle text-xs">
                      {company.internalProductPath && (
                        <Link
                          href={company.internalProductPath}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-soft border border-emerald-border px-3 py-1 font-semibold text-emerald-deep hover:bg-emerald-soft/80 transition-colors"
                        >
                          View {company.name} on NaijaDirectory
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      )}
                      {company.internalCategoryPath && company.internalCategoryLabel && (
                        <Link
                          href={company.internalCategoryPath}
                          className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-canvas px-3 py-1 font-medium text-ink-muted hover:text-ink transition-colors"
                        >
                          Browse {company.internalCategoryLabel}
                        </Link>
                      )}
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* Editorial Sections */}
            {post.sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 space-y-4"
              >
                <h2 className="font-display text-2xl font-bold text-ink">
                  {section.heading}
                </h2>

                {section.paragraphs?.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-base text-ink leading-relaxed"
                  >
                    {paragraph}
                  </p>
                ))}

                {section.numberedPoints && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {section.numberedPoints.map((point) => (
                      <div
                        key={point.title}
                        className="rounded-2xl border border-border-subtle bg-surface p-4 space-y-1.5"
                      >
                        <h3 className="font-display text-sm font-bold text-ink">
                          {point.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                          {point.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {section.ctaText && (
                  <Card className="border-emerald-border bg-emerald-soft p-5 sm:p-6 space-y-4">
                    <p className="text-sm sm:text-base font-medium text-ink leading-relaxed">
                      {section.ctaText}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href="/explore"
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-deep px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
                      >
                        Explore Directory
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/dashboard/products/new"
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-border bg-surface px-5 py-2.5 text-xs font-semibold text-emerald-deep hover:bg-surface-muted transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Submit Your Product
                      </Link>
                    </div>
                  </Card>
                )}
              </section>
            ))}

            {/* Frequently Asked Questions */}
            <section id="faqs" className="scroll-mt-24 space-y-4 pt-2">
              <h2 className="font-display text-2xl font-bold text-ink">
                Frequently Asked Questions
              </h2>
              <div className="space-y-3">
                {post.faqs.map((faq) => (
                  <div
                    key={faq.question}
                    className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-2"
                  >
                    <h3 className="font-display text-base font-bold text-ink">
                      {faq.question}
                    </h3>
                    <p className="text-sm text-ink-muted leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Editorial Note */}
            <p className="border-t border-border-subtle pt-4 text-xs italic text-ink-muted">
              {post.editorialNote}
            </p>

            {/* Bottom Share & Back to Blog */}
            <div className="space-y-4">
              <ShareArticleBar title={post.title} url={canonicalUrl} />
              <div className="flex items-center justify-between">
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-deep hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Back to all blog articles
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
                >
                  Browse directory
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {relatedPosts.length > 0 && (
              <section
                aria-label="Related articles"
                className="space-y-4 pt-4 border-t border-border-subtle"
              >
                <h2 className="font-display text-xl font-bold text-ink">
                  Related Articles
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {relatedPosts.map((related) => (
                    <Link
                      key={related.slug}
                      href={`/blog/${related.slug}`}
                      className="rounded-2xl border border-border-subtle bg-surface p-4 hover:border-emerald-deep/40 transition-colors"
                    >
                      <Badge variant="emerald">{related.category}</Badge>
                      <h3 className="mt-2 font-display text-sm font-bold text-ink">
                        {related.title}
                      </h3>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </article>

          {/* Desktop Sticky Table of Contents Sidebar */}
          <aside className="hidden lg:block lg:col-span-4">
            <div className="sticky top-24 space-y-4">
              <nav
                aria-label="Table of contents"
                className="rounded-2xl border border-border-subtle bg-surface p-5"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted mb-3">
                  <List
                    className="h-3.5 w-3.5 text-emerald-deep"
                    aria-hidden="true"
                  />
                  Table of Contents
                </div>
                <ol className="space-y-1.5 text-xs">
                  {tocItems.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="block rounded-lg px-2.5 py-1.5 text-ink-muted hover:bg-surface-muted hover:text-emerald-deep transition-colors"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>

              <Card className="p-5 space-y-3 bg-emerald-soft/60 border-emerald-border">
                <h2 className="font-display text-sm font-bold text-ink">
                  Building a Nigerian Digital Product?
                </h2>
                <p className="text-xs text-ink-muted leading-relaxed">
                  List your SaaS, API, or app on NaijaDirectory for free and
                  reach early adopters across Nigeria.
                </p>
                <Link
                  href="/dashboard/products/new"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-emerald-deep px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Submit Your Product
                </Link>
              </Card>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
      <MobileBottomNav />
      <ScrollToTopButton />
    </div>
  );
}

