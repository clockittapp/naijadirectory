import type { Metadata } from "next";
import { getAppUrl } from "@/lib/env";
import type { LaunchSummary } from "@/modules/launches/service";
import type { PublicFounderProfile } from "@/modules/founders/service";
import {
  AVAILABILITY_LABELS,
  NIGERIAN_CONNECTION_LABELS,
  PRICING_MODEL_LABELS,
  type ProductDetail,
} from "@/modules/products/types";

export const SITE_NAME = "NaijaLaunches";
export const SITE_TAGLINE = "Nigerian Digital Product Discovery & Launch Platform";
export const SITE_DESCRIPTION =
  "A free, community-supported directory and launch platform for Nigerian-built SaaS products, mobile apps, APIs, and digital tools.";

export const DEFAULT_KEYWORDS = [
  "NaijaLaunches",
  "Nigerian SaaS",
  "Nigerian tech products",
  "Nigerian startups",
  "Nigerian software directory",
  "Made in Nigeria tech",
  "Nigerian fintech",
  "Nigerian developer tools",
  "African SaaS directory",
];

/**
 * Normalizes a relative path against the configured application base URL.
 */
export function buildCanonicalUrl(path: string, baseUrl = getAppUrl()): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (!path || path === "/") {
    return `${cleanBase}/`;
  }
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${cleanBase}${cleanPath.replace(/\/+$/, "")}`;
}

/**
 * Safely serializes JSON-LD so embedded script tags cannot break out on `<`.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

interface BuildPageMetadataInput {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article" | "profile";
  noIndex?: boolean;
  keywords?: string[];
  images?: Array<{ url: string; alt?: string }>;
}

/**
 * Builds consistent Next.js Metadata with canonical URL, OpenGraph, and Twitter tags.
 */
export function buildPageMetadata({
  title,
  description,
  path,
  type = "website",
  noIndex = false,
  keywords,
  images,
}: BuildPageMetadataInput): Metadata {
  const canonical = buildCanonicalUrl(path);
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical,
    },
    openGraph: {
      title: fullTitle,
      description,
      url: canonical,
      siteName: SITE_NAME,
      locale: "en_NG",
      type,
      ...(images && images.length > 0 ? { images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      ...(images && images.length > 0
        ? { images: images.map((img) => img.url) }
        : {}),
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
            googleBot: {
              index: false,
              follow: false,
            },
          },
        }
      : {}),
  };
}

export function buildOrganizationJsonLd(baseUrl = getAppUrl()) {
  const url = buildCanonicalUrl("/", baseUrl);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url,
    logo: buildCanonicalUrl("/icon.svg", baseUrl),
    description: SITE_DESCRIPTION,
    areaServed: {
      "@type": "Country",
      name: "Nigeria",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      url: buildCanonicalUrl("/contact", baseUrl),
      availableLanguage: ["English"],
    },
  };
}

export function buildWebSiteJsonLd(baseUrl = getAppUrl()) {
  const url = buildCanonicalUrl("/", baseUrl);
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: `${SITE_NAME} — ${SITE_TAGLINE}`,
    url,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${url.replace(/\/$/, "")}/explore?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  baseUrl = getAppUrl()
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path, baseUrl),
    })),
  };
}

export function buildItemListJsonLd(
  input: {
    name: string;
    description?: string;
    path: string;
    items: Array<{ name: string; path: string; description?: string }>;
  },
  baseUrl = getAppUrl()
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    url: buildCanonicalUrl(input.path, baseUrl),
    numberOfItems: input.items.length,
    itemListElement: input.items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: buildCanonicalUrl(item.path, baseUrl),
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}

export function buildSoftwareApplicationJsonLd(
  product: ProductDetail,
  options: {
    ratingAverage: number | null;
    ratingCount: number;
    showAggregateRating: boolean;
  },
  baseUrl = getAppUrl()
) {
  const canonicalUrl = buildCanonicalUrl(`/products/${product.slug}`, baseUrl);
  const isFreeTier =
    product.pricing_model === "free" ||
    product.pricing_model === "freemium" ||
    product.pricing_model === "open_source";

  const imageUrl = product.logo_url
    ? product.logo_url.startsWith("http")
      ? product.logo_url
      : buildCanonicalUrl(product.logo_url, baseUrl)
    : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: product.name,
    headline: product.tagline,
    description: product.short_description,
    url: canonicalUrl,
    sameAs: product.website_url,
    ...(imageUrl ? { image: imageUrl } : {}),
    applicationCategory: product.category_name,
    operatingSystem:
      product.platforms.length > 0 ? product.platforms.join(", ") : "Web",
    ...(product.published_at ? { datePublished: product.published_at } : {}),
    ...(product.updated_at ? { dateModified: product.updated_at } : {}),
    offers: {
      "@type": "Offer",
      ...(isFreeTier ? { price: "0", priceCurrency: "USD" } : {}),
      category: PRICING_MODEL_LABELS[product.pricing_model],
      availability:
        product.availability_status === "live"
          ? "https://schema.org/InStock"
          : "https://schema.org/PreOrder",
    },
    ...(product.founders.length > 0
      ? {
          author: product.founders.map((founder) => ({
            "@type": "Person",
            name: founder.display_name,
            url: buildCanonicalUrl(`/founders/${founder.username}`, baseUrl),
          })),
        }
      : {}),
    ...(options.showAggregateRating && options.ratingAverage !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(options.ratingAverage.toFixed(2)),
            reviewCount: options.ratingCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    keywords: [
      product.category_name,
      PRICING_MODEL_LABELS[product.pricing_model],
      AVAILABILITY_LABELS[product.availability_status],
      NIGERIAN_CONNECTION_LABELS[product.nigerian_connection_type],
      ...product.tags.map((t) => t.name),
    ].join(", "),
  };
}

export function buildFounderProfileJsonLd(
  founder: PublicFounderProfile,
  baseUrl = getAppUrl()
) {
  const profileUrl = buildCanonicalUrl(`/founders/${founder.username}`, baseUrl);
  const sameAs = [
    founder.website_url,
    ...Object.values(founder.social_links ?? {}),
  ].filter((link): link is string => Boolean(link && link.startsWith("http")));

  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: profileUrl,
    mainEntity: {
      "@type": "Person",
      name: founder.display_name,
      alternateName: `@${founder.username}`,
      ...(founder.bio ? { description: founder.bio } : {}),
      ...(founder.location
        ? {
            homeLocation: {
              "@type": "Place",
              name: founder.location,
            },
          }
        : {}),
      url: profileUrl,
      ...(sameAs.length > 0 ? { sameAs } : {}),
    },
  };
}

export function buildLaunchArticleJsonLd(
  launch: LaunchSummary,
  commentCount: number,
  baseUrl = getAppUrl()
) {
  const launchUrl = buildCanonicalUrl(`/launches/${launch.slug}`, baseUrl);
  const productUrl = buildCanonicalUrl(`/products/${launch.product.slug}`, baseUrl);

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: launch.title,
    description: launch.description.slice(0, 200),
    url: launchUrl,
    ...(launch.launch_date ? { datePublished: launch.launch_date } : {}),
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: buildCanonicalUrl("/", baseUrl),
    },
    about: {
      "@type": "SoftwareApplication",
      name: launch.product.name,
      applicationCategory: launch.product.category_name,
      url: productUrl,
      sameAs: launch.product.website_url,
    },
    interactionStatistic: [
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/LikeAction",
        userInteractionCount: launch.vote_count,
      },
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/CommentAction",
        userInteractionCount: commentCount,
      },
    ],
  };
}

export function buildFaqPageJsonLd(
  faqs: Array<{ question: string; answer: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildBlogPostingJsonLd(
  input: {
    headline: string;
    description: string;
    path: string;
    imagePath: string;
    datePublished: string;
    dateModified?: string;
    authorName: string;
    category: string;
    keywords: string[];
    wordCount?: number;
  },
  baseUrl = getAppUrl()
) {
  const articleUrl = buildCanonicalUrl(input.path, baseUrl);
  const imageUrl = buildCanonicalUrl(input.imagePath, baseUrl);
  const siteUrl = buildCanonicalUrl("/", baseUrl);

  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.headline,
    description: input.description,
    url: articleUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    image: [imageUrl],
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    articleSection: input.category,
    keywords: input.keywords.join(", "),
    ...(input.wordCount ? { wordCount: input.wordCount } : {}),
    inLanguage: "en-NG",
    author: {
      "@type": "Organization",
      name: input.authorName,
      url: siteUrl,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: siteUrl,
    },
  };
}
