import { describe, expect, it } from "vitest";
import {
  BlogPostInputSchema,
  estimateBlogReadingTime,
  mapDbRowToBlogPost,
  mergeBlogPostsWithFallback,
  slugifyBlogTitle,
  type AdminBlogPostRow,
} from "@/modules/blog/service";
import type { BlogPost } from "@/modules/blog/types";

function makeDbRow(overrides: Partial<AdminBlogPostRow> = {}): AdminBlogPostRow {
  return {
    id: "post-1",
    slug: "nigerian-fintech-apis",
    title: "Top Nigerian Fintech APIs",
    seo_title: "Top Nigerian Fintech APIs for Builders",
    meta_description:
      "A practical guide to Nigerian-built fintech APIs powering modern software.",
    focus_keyword: "Nigerian fintech APIs",
    keywords: ["fintech", "APIs", "Nigeria"],
    category: "Ecosystem Guide",
    author: "NaijaDirectory Editorial",
    reading_time_minutes: 6,
    cover_image_url: "/images/blog/cover.svg",
    cover_image_alt: "Cover",
    intro_paragraphs: ["Nigeria has a thriving API ecosystem."],
    companies: [],
    sections: [
      {
        id: "overview",
        heading: "Overview",
        paragraphs: ["APIs simplify payments and banking integrations."],
      },
    ],
    faqs: [
      {
        question: "Are these APIs free to test?",
        answer: "Most provide sandbox environments for developers.",
      },
    ],
    editorial_note: "Verify pricing on official sites.",
    is_published: true,
    published_at: "2026-12-20",
    created_at: "2026-12-20T09:00:00Z",
    updated_at: "2026-12-21T10:00:00Z",
    ...overrides,
  };
}

describe("blog CMS service helpers", () => {
  it("slugifies titles safely", () => {
    expect(slugifyBlogTitle("Top 10 Nigerian Tech Startups & APIs!")).toBe(
      "top-10-nigerian-tech-startups-apis"
    );
    expect(slugifyBlogTitle("  ---Hello   World--- ")).toBe("hello-world");
  });

  it("estimates reading time with a 1-minute minimum", () => {
    expect(
      estimateBlogReadingTime({
        title: "Short",
        introParagraphs: ["Tiny intro."],
        sections: [],
        companies: [],
        faqs: [],
      })
    ).toBe(1);

    const longParagraph = Array.from({ length: 420 }, () => "word").join(" ");
    expect(
      estimateBlogReadingTime({
        title: "Long Article",
        introParagraphs: [longParagraph],
        sections: [],
        companies: [],
        faqs: [],
      })
    ).toBe(2);
  });

  it("validates valid blog post input and rejects invalid slug/date", () => {
    const valid = BlogPostInputSchema.safeParse({
      slug: "nigerian-saas-guide",
      title: "Nigerian SaaS Guide",
      seoTitle: "Nigerian SaaS Guide",
      metaDescription: "Explore the best Nigerian SaaS tools for growing teams.",
      category: "Ecosystem Guide",
      author: "Editorial",
      introParagraphs: ["Intro paragraph."],
      publishedAt: "2026-12-22",
      isPublished: true,
    });
    expect(valid.success).toBe(true);

    const invalidSlug = BlogPostInputSchema.safeParse({
      slug: "Bad Slug!",
      title: "Nigerian SaaS Guide",
      seoTitle: "Nigerian SaaS Guide",
      metaDescription: "Explore the best Nigerian SaaS tools for growing teams.",
      category: "Ecosystem Guide",
      author: "Editorial",
      introParagraphs: ["Intro paragraph."],
      publishedAt: "2026-12-22",
    });
    expect(invalidSlug.success).toBe(false);

    const invalidDate = BlogPostInputSchema.safeParse({
      slug: "valid-slug",
      title: "Nigerian SaaS Guide",
      seoTitle: "Nigerian SaaS Guide",
      metaDescription: "Explore the best Nigerian SaaS tools for growing teams.",
      category: "Ecosystem Guide",
      author: "Editorial",
      introParagraphs: ["Intro paragraph."],
      publishedAt: "22-12-2026",
    });
    expect(invalidDate.success).toBe(false);
  });

  it("maps a database row to a BlogPost object", () => {
    const mapped = mapDbRowToBlogPost(makeDbRow());
    expect(mapped.slug).toBe("nigerian-fintech-apis");
    expect(mapped.seoTitle).toBe("Top Nigerian Fintech APIs for Builders");
    expect(mapped.updatedAt).toBe("2026-12-21");
    expect(mapped.coverImage.src).toBe("/images/blog/cover.svg");
    expect(mapped.faqs).toHaveLength(1);
  });

  it("merges published DB posts with fallback and lets DB drafts hide matching fallback slugs", () => {
    const fallback: BlogPost[] = [
      {
        slug: "starter-one",
        title: "Starter One",
        seoTitle: "Starter One",
        metaDescription: "Starter one description.",
        focusKeyword: "",
        keywords: [],
        category: "Guide",
        publishedAt: "2026-12-01",
        author: "Team",
        readingTimeMinutes: 4,
        coverImage: {
          src: "/images/blog/starter.svg",
          alt: "Starter",
          width: 1200,
          height: 630,
        },
        introParagraphs: ["Intro"],
        companies: [],
        sections: [],
        faqs: [],
        editorialNote: "",
      },
      {
        slug: "starter-two",
        title: "Starter Two",
        seoTitle: "Starter Two",
        metaDescription: "Starter two description.",
        focusKeyword: "",
        keywords: [],
        category: "Guide",
        publishedAt: "2026-12-05",
        author: "Team",
        readingTimeMinutes: 4,
        coverImage: {
          src: "/images/blog/starter.svg",
          alt: "Starter",
          width: 1200,
          height: 630,
        },
        introParagraphs: ["Intro"],
        companies: [],
        sections: [],
        faqs: [],
        editorialNote: "",
      },
    ];

    const dbRows: AdminBlogPostRow[] = [
      makeDbRow({
        id: "db-1",
        slug: "starter-one",
        title: "Starter One Unpublished",
        is_published: false,
      }),
      makeDbRow({
        id: "db-2",
        slug: "new-db-post",
        title: "New DB Post",
        is_published: true,
        published_at: "2026-12-22",
      }),
    ];

    const merged = mergeBlogPostsWithFallback(dbRows, fallback);
    expect(merged.map((p) => p.slug)).toEqual(["new-db-post", "starter-two"]);
  });
});
