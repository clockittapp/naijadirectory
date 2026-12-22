import type {
  BlogArticleSection,
  BlogCompanyProfile,
  BlogFaqItem,
} from "./types";

/**
 * Generates a URL-safe slug from an article title or raw input.
 */
export function slugifyBlogTitle(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Estimates reading time in minutes (~200 words/min) from article blocks.
 */
export function estimateBlogReadingTime(input: {
  title: string;
  introParagraphs: string[];
  sections: BlogArticleSection[];
  companies: BlogCompanyProfile[];
  faqs: BlogFaqItem[];
}): number {
  const words = [
    input.title,
    ...input.introParagraphs,
    ...input.companies.flatMap((c) => [c.name, ...c.paragraphs]),
    ...input.sections.flatMap((s) => [
      s.heading,
      ...(s.paragraphs ?? []),
      ...(s.numberedPoints?.flatMap((p) => [p.title, p.body]) ?? []),
      s.ctaText ?? "",
    ]),
    ...input.faqs.flatMap((f) => [f.question, f.answer]),
  ]
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return Math.max(1, Math.round(words / 200));
}
