import { describe, expect, it } from "vitest";
import {
  BLOG_POSTS,
  getAllBlogPosts,
  getBlogPostBySlug,
} from "@/modules/blog/posts";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
} from "@/lib/seo";
import sitemap from "@/app/sitemap";

describe("Blog Article & SEO Integration", () => {
  it("exposes the 10 Nigerian Tech Startups article with all 10 companies and 5 FAQs", () => {
    const post = getBlogPostBySlug("nigerian-tech-startups-digital-products");
    expect(post).not.toBeNull();
    expect(post?.seoTitle).toBe(
      "10 Nigerian Tech Startups and Digital Products to Know"
    );
    expect(post?.metaDescription).toBe(
      "Discover 10 Nigerian tech startups and digital products building solutions in fintech, business management, payments, savings and software."
    );
    expect(post?.focusKeyword).toBe("Nigerian tech startups");
    expect(post?.companies).toHaveLength(10);
    expect(post?.companies.map((c) => c.name)).toEqual([
      "Paystack",
      "Flutterwave",
      "Moniepoint",
      "PiggyVest",
      "Cowrywise",
      "Kuda",
      "Bumpa",
      "Termii",
      "Mono",
      "Paga",
    ]);
    expect(post?.faqs).toHaveLength(5);
    expect(getAllBlogPosts().length).toBe(BLOG_POSTS.length);
  });

  it("generates BlogPosting, BreadcrumbList, and FAQPage JSON-LD for the article", () => {
    const post = getBlogPostBySlug("nigerian-tech-startups-digital-products")!;
    const articleJsonLd = buildBlogPostingJsonLd(
      {
        headline: post.title,
        description: post.metaDescription,
        path: `/blog/${post.slug}`,
        imagePath: post.coverImage.src,
        datePublished: post.publishedAt,
        authorName: post.author,
        category: post.category,
        keywords: post.keywords,
      },
      "https://naijadirectory.ng"
    );

    expect(articleJsonLd["@type"]).toBe("BlogPosting");
    expect(articleJsonLd.url).toBe(
      "https://naijadirectory.ng/blog/nigerian-tech-startups-digital-products"
    );
    expect(articleJsonLd.image).toEqual([
      "https://naijadirectory.ng/images/blog/nigerian-tech-startups-cover.svg",
    ]);

    const breadcrumbs = buildBreadcrumbJsonLd(
      [
        { name: "Home", path: "/" },
        { name: "Blog", path: "/blog" },
        { name: post.title, path: `/blog/${post.slug}` },
      ],
      "https://naijadirectory.ng"
    );
    expect(breadcrumbs["@type"]).toBe("BreadcrumbList");
    expect(breadcrumbs.itemListElement).toHaveLength(3);

    const faqSchema = buildFaqPageJsonLd(post.faqs);
    expect(faqSchema["@type"]).toBe("FAQPage");
    expect(faqSchema.mainEntity).toHaveLength(5);
  });

  it("includes /blog and the article URL in sitemap()", async () => {
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(urls.some((u) => u.endsWith("/blog"))).toBe(true);
    expect(
      urls.some((u) =>
        u.endsWith("/blog/nigerian-tech-startups-digital-products")
      )
    ).toBe(true);
  });
});
