import { describe, expect, it, vi } from "vitest";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalUrl,
  buildFaqPageJsonLd,
  buildFounderProfileJsonLd,
  buildLaunchArticleJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildSoftwareApplicationJsonLd,
  buildWebSiteJsonLd,
  serializeJsonLd,
} from "@/lib/seo";
import { getGaMeasurementId } from "@/lib/env";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GET as getLlmsTxt } from "@/app/llms.txt/route";
import { GET as getLlmsFullTxt } from "@/app/llms-full.txt/route";
import type { ProductDetail } from "@/modules/products/types";

vi.mock("@/modules/products/queries", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/products/queries")>();
  return {
    ...actual,
    getActiveCategories: vi.fn().mockResolvedValue([
      {
        id: "cat-1",
        name: "Fintech",
        slug: "fintech",
        description: "Payments and financial infrastructure",
        sort_order: 1,
        is_active: true,
        created_at: "2026-01-01T00:00:00.000Z",
      },
    ]),
    fetchPublishedCatalog: vi.fn().mockResolvedValue([
      {
        id: "prod-1",
        name: "PayNaija",
        slug: "paynaija",
        tagline: "Fast Naira checkout API",
        short_description: "Accept Naira payments in minutes.",
        full_description: "Full description for PayNaija.",
        website_url: "https://paynaija.ng",
        logo_url: null,
        category_name: "Fintech",
        category_slug: "fintech",
        pricing_model: "freemium",
        platforms: ["web", "api"],
        availability_status: "live",
        nigerian_connection_type: "nigerian_founded",
        nigerian_connection_description: "Founded in Lagos, Nigeria.",
        verification_status: "verified",
        publication_status: "published",
        is_featured: true,
        vote_count: 42,
        is_launching_now: true,
        published_at: "2026-02-01T00:00:00.000Z",
        updated_at: "2026-02-10T00:00:00.000Z",
        tags: [{ id: "tag-1", name: "payments", slug: "payments" }],
        images: [],
        founders: [
          {
            username: "ada",
            display_name: "Ada Obi",
            avatar_url: null,
            ownership_role: "founder",
          },
        ],
        rating_average: 4.8,
        rating_count: 5,
        active_launch: null,
        source: "supabase",
      } satisfies ProductDetail,
    ]),
  };
});

vi.mock("@/modules/launches/service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/launches/service")>();
  return {
    ...actual,
    getPublicLaunches: vi.fn().mockResolvedValue([
      {
        id: "launch-1",
        product_id: "prod-1",
        slug: "paynaija-v2",
        title: "PayNaija v2 Launch",
        description: "Instant transfers and virtual accounts for Nigerian SaaS.",
        launch_date: "2026-02-15",
        status: "published",
        vote_count: 19,
        product: {
          name: "PayNaija",
          slug: "paynaija",
          tagline: "Fast Naira checkout API",
          website_url: "https://paynaija.ng",
          logo_url: null,
          category_name: "Fintech",
        },
        source: "supabase",
      },
    ]),
  };
});

vi.mock("@/modules/founders/service", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/founders/service")>();
  return {
    ...actual,
    getPublicFounders: vi.fn().mockResolvedValue([
      {
        id: "user-1",
        username: "ada",
        display_name: "Ada Obi",
        avatar_url: null,
        bio: "Building payments infrastructure in Lagos.",
        location: "Lagos, Nigeria",
        website_url: "https://ada.dev",
        social_links: { x: "https://x.com/ada" },
        products: [],
        source: "supabase",
      },
    ]),
  };
});

describe("SEO & AEO helpers", () => {
  it("normalizes canonical URLs cleanly", () => {
    expect(buildCanonicalUrl("/", "https://NaijaLaunches.ng/")).toBe(
      "https://NaijaLaunches.ng/"
    );
    expect(buildCanonicalUrl("explore/", "https://NaijaLaunches.ng/")).toBe(
      "https://NaijaLaunches.ng/explore"
    );
  });

  it("escapes < in JSON-LD serialization", () => {
    const serialized = serializeJsonLd({ name: "<script>alert(1)</script>" });
    expect(serialized).not.toContain("<script>");
    expect(serialized).toContain("\\u003cscript>");
  });

  it("builds page metadata with canonical, OG, Twitter, and optional noindex", () => {
    const meta = buildPageMetadata({
      title: "Explore Directory",
      description: "Browse Nigerian products.",
      path: "/explore",
      noIndex: true,
    });

    expect(meta.alternates?.canonical).toContain("/explore");
    expect(meta.openGraph?.title).toBe("Explore Directory | NaijaLaunches");
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
    expect(meta.robots).toEqual({
      index: false,
      follow: false,
      googleBot: { index: false, follow: false },
    });
  });

  it("builds Organization, WebSite SearchAction, Breadcrumb, and FAQ JSON-LD", () => {
    const org = buildOrganizationJsonLd("https://NaijaLaunches.ng");
    expect(org["@type"]).toBe("Organization");

    const site = buildWebSiteJsonLd("https://NaijaLaunches.ng");
    expect(site.potentialAction["@type"]).toBe("SearchAction");
    expect(site.potentialAction.target.urlTemplate).toBe(
      "https://NaijaLaunches.ng/explore?q={search_term_string}"
    );

    const breadcrumbs = buildBreadcrumbJsonLd(
      [
        { name: "Home", path: "/" },
        { name: "Fintech", path: "/categories/fintech" },
      ],
      "https://NaijaLaunches.ng"
    );
    expect(breadcrumbs.itemListElement).toHaveLength(2);

    const faq = buildFaqPageJsonLd([
      { question: "Is it free?", answer: "Yes, standard listings are free." },
    ]);
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity).toHaveLength(1);
  });

  it("builds SoftwareApplication, Founder Profile, and Launch Article JSON-LD", () => {
    const sampleProduct: ProductDetail = {
      id: "prod-1",
      name: "PayNaija",
      slug: "paynaija",
      tagline: "Fast Naira checkout API",
      short_description: "Accept Naira payments in minutes.",
      full_description: "Full description.",
      website_url: "https://paynaija.ng",
      logo_url: null,
      category_name: "Fintech",
      category_slug: "fintech",
      pricing_model: "freemium",
      platforms: ["web", "api"],
      availability_status: "live",
      nigerian_connection_type: "nigerian_founded",
      nigerian_connection_description: "Founded in Lagos.",
      verification_status: "verified",
      publication_status: "published",
      is_featured: true,
      vote_count: 10,
      is_launching_now: false,
      published_at: "2026-02-01T00:00:00.000Z",
      updated_at: "2026-02-10T00:00:00.000Z",
      tags: [],
      images: [],
      founders: [
        {
          username: "ada",
          display_name: "Ada Obi",
          avatar_url: null,
          ownership_role: "founder",
        },
      ],
      rating_average: 4.5,
      rating_count: 4,
      active_launch: null,
      source: "supabase",
    };

    const withRating = buildSoftwareApplicationJsonLd(
      sampleProduct,
      { ratingAverage: 4.5, ratingCount: 4, showAggregateRating: true },
      "https://NaijaLaunches.ng"
    );
    expect(withRating.aggregateRating).toEqual({
      "@type": "AggregateRating",
      ratingValue: 4.5,
      reviewCount: 4,
      bestRating: 5,
      worstRating: 1,
    });
    expect(withRating.offers.price).toBe("0");

    const withoutRating = buildSoftwareApplicationJsonLd(
      sampleProduct,
      { ratingAverage: null, ratingCount: 1, showAggregateRating: false },
      "https://NaijaLaunches.ng"
    );
    expect(withoutRating.aggregateRating).toBeUndefined();

    const founderLd = buildFounderProfileJsonLd(
      {
        id: "u1",
        username: "ada",
        display_name: "Ada Obi",
        avatar_url: null,
        bio: "Builder",
        location: "Lagos",
        website_url: "https://ada.dev",
        social_links: { x: "https://x.com/ada" },
        products: [],
        source: "supabase",
      },
      "https://NaijaLaunches.ng"
    );
    expect(founderLd["@type"]).toBe("ProfilePage");
    expect(founderLd.mainEntity.sameAs).toEqual([
      "https://ada.dev",
      "https://x.com/ada",
    ]);

    const launchLd = buildLaunchArticleJsonLd(
      {
        id: "l1",
        product_id: "prod-1",
        slug: "paynaija-v2",
        title: "PayNaija v2",
        description: "Launch description",
        launch_date: "2026-02-15",
        status: "published",
        vote_count: 12,
        product: {
          name: "PayNaija",
          slug: "paynaija",
          tagline: "Fast Naira checkout API",
          website_url: "https://paynaija.ng",
          logo_url: null,
          category_name: "Fintech",
        },
        source: "supabase",
      },
      3,
      "https://NaijaLaunches.ng"
    );
    expect(launchLd["@type"]).toBe("Article");
    expect(launchLd.interactionStatistic[0].userInteractionCount).toBe(12);
    expect(launchLd.interactionStatistic[1].userInteractionCount).toBe(3);
  });
});

describe("robots.ts, sitemap.ts, and llms.txt routes", () => {
  it("allows AI crawlers and public routes while disallowing private routes", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const userAgents = rules.map((r) => r.userAgent);

    expect(userAgents).toContain("*");
    expect(userAgents).toContain("GPTBot");
    expect(userAgents).toContain("OAI-SearchBot");
    expect(userAgents).toContain("ClaudeBot");
    expect(userAgents).toContain("PerplexityBot");
    expect(userAgents).toContain("Google-Extended");

    const defaultRule = rules.find((r) => r.userAgent === "*");
    expect(defaultRule?.allow).toContain("/llms.txt");
    expect(defaultRule?.allow).toContain("/launches");
    expect(defaultRule?.allow).toContain("/founders");
    expect(defaultRule?.allow).toContain("/blog");
    expect(defaultRule?.allow).toContain("/mcp");
    expect(defaultRule?.allow).toContain("/contact");
    expect(defaultRule?.disallow).toContain("/dashboard");
    expect(defaultRule?.disallow).toContain("/profile");
    expect(defaultRule?.disallow).toContain("/oauth");
    expect(config.sitemap).toContain("/sitemap.xml");
  });

  it("includes static, category, product, launch, and founder URLs in sitemap", async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls.some((u) => u.endsWith("/explore"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/contact"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/launches"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/founders"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/categories/fintech"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/products/paynaija"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/launches/paynaija-v2"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/founders/ada"))).toBe(true);
  });

  it("includes logo and contactPoint in Organization schema and validates GA4 ID format", () => {
    const org = buildOrganizationJsonLd("https://naijalaunches.vercel.app");
    expect(org.logo).toBe("https://naijalaunches.vercel.app/icon.svg");
    expect(org.contactPoint.url).toBe("https://naijalaunches.vercel.app/contact");

    const prev = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-TEST12345";
    expect(getGaMeasurementId()).toBe("G-TEST12345");
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "invalid-id";
    expect(getGaMeasurementId()).toBeNull();
    if (prev === undefined) {
      delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    } else {
      process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = prev;
    }
  });

  it("serves llms.txt and llms-full.txt as markdown plain text", async () => {
    const resSummary = await getLlmsTxt();
    expect(resSummary.status).toBe(200);
    expect(resSummary.headers.get("content-type")).toContain("text/plain");
    const summaryText = await resSummary.text();
    expect(summaryText).toContain("# NaijaLaunches");
    expect(summaryText).toContain("/llms-full.txt");
    expect(summaryText).toContain("PayNaija");

    const resFull = await getLlmsFullTxt();
    expect(resFull.status).toBe(200);
    expect(resFull.headers.get("content-type")).toContain("text/plain");
    const fullText = await resFull.text();
    expect(fullText).toContain("# NaijaLaunches — Full Directory Index");
    expect(fullText).toContain("### PayNaija");
    expect(fullText).toContain("### PayNaija v2 Launch");
    expect(fullText).toContain("Ada Obi (@ada)");
  });
});
