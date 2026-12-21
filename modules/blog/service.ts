import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditLog } from "@/modules/admin/audit";
import { BLOG_POSTS } from "./posts";
import type {
  BlogArticleSection,
  BlogCompanyProfile,
  BlogFaqItem,
  BlogPost,
} from "./types";

export interface AdminBlogPostRow {
  id: string;
  slug: string;
  title: string;
  seo_title: string;
  meta_description: string;
  focus_keyword: string;
  keywords: string[];
  category: string;
  author: string;
  reading_time_minutes: number;
  cover_image_url: string;
  cover_image_alt: string;
  intro_paragraphs: string[];
  companies: BlogCompanyProfile[];
  sections: BlogArticleSection[];
  faqs: BlogFaqItem[];
  editorial_note: string;
  is_published: boolean;
  published_at: string;
  created_at: string;
  updated_at: string;
}

const BlogCompanySchema = z.object({
  rank: z.number().int().min(1),
  id: z.string().min(1),
  name: z.string().min(1),
  categoryLabel: z.string().min(1),
  websiteUrl: z.string().url("Company website must be a valid URL"),
  paragraphs: z.array(z.string().min(1)).min(1),
  internalProductPath: z.string().optional(),
  internalCategoryPath: z.string().optional(),
  internalCategoryLabel: z.string().optional(),
});

const BlogSectionSchema = z.object({
  id: z.string().min(1),
  heading: z.string().min(1),
  paragraphs: z.array(z.string().min(1)).optional(),
  numberedPoints: z
    .array(
      z.object({
        title: z.string().min(1),
        body: z.string().min(1),
      })
    )
    .optional(),
  ctaText: z.string().optional(),
});

const BlogFaqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

export const BlogPostInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters")
    .max(120, "Slug is too long")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may only contain lowercase letters, numbers, and hyphens"
    ),
  title: z.string().trim().min(4, "Title must be at least 4 characters").max(180),
  seoTitle: z.string().trim().min(4, "SEO title is required").max(180),
  metaDescription: z
    .string()
    .trim()
    .min(10, "Meta description must be at least 10 characters")
    .max(320),
  focusKeyword: z.string().trim().max(100).default(""),
  keywords: z.array(z.string().trim().min(1)).default([]),
  category: z.string().trim().min(2, "Category is required").max(80),
  author: z.string().trim().min(2, "Author is required").max(100),
  readingTimeMinutes: z.number().int().min(1).max(60).default(5),
  coverImageUrl: z
    .string()
    .trim()
    .min(1, "Cover image URL is required")
    .default("/images/blog/nigerian-tech-startups-cover.svg"),
  coverImageAlt: z.string().trim().max(300).default(""),
  introParagraphs: z
    .array(z.string().trim().min(1))
    .min(1, "Add at least one intro paragraph"),
  companies: z.array(BlogCompanySchema).default([]),
  sections: z.array(BlogSectionSchema).default([]),
  faqs: z.array(BlogFaqSchema).default([]),
  editorialNote: z.string().trim().max(500).default(""),
  isPublished: z.boolean().default(false),
  publishedAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Publish date must be YYYY-MM-DD"),
});

export type BlogPostInput = z.infer<typeof BlogPostInputSchema>;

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

export function mapDbRowToBlogPost(row: AdminBlogPostRow): BlogPost {
  return {
    slug: row.slug,
    title: row.title,
    seoTitle: row.seo_title || row.title,
    metaDescription: row.meta_description,
    focusKeyword: row.focus_keyword || "",
    keywords: Array.isArray(row.keywords) ? row.keywords : [],
    category: row.category || "Ecosystem Guide",
    publishedAt: row.published_at,
    updatedAt: row.updated_at ? row.updated_at.slice(0, 10) : row.published_at,
    author: row.author || "NaijaDirectory Editorial",
    readingTimeMinutes: row.reading_time_minutes || 5,
    coverImage: {
      src: row.cover_image_url || "/images/blog/nigerian-tech-startups-cover.svg",
      alt: row.cover_image_alt || row.title,
      width: 1200,
      height: 630,
    },
    introParagraphs: Array.isArray(row.intro_paragraphs)
      ? row.intro_paragraphs
      : [],
    companies: Array.isArray(row.companies) ? row.companies : [],
    sections: Array.isArray(row.sections) ? row.sections : [],
    faqs: Array.isArray(row.faqs) ? row.faqs : [],
    editorialNote: row.editorial_note || "",
  };
}

/**
 * Merges database-managed blog posts with built-in starter posts.
 * Any slug present in the database (published or draft) takes precedence over static fallback.
 */
export function mergeBlogPostsWithFallback(
  dbRows: AdminBlogPostRow[],
  fallbackPosts: BlogPost[] = BLOG_POSTS
): BlogPost[] {
  const dbSlugs = new Set(dbRows.map((r) => r.slug));
  const publishedDbPosts = dbRows
    .filter((r) => r.is_published)
    .map(mapDbRowToBlogPost);
  const remainingFallback = fallbackPosts.filter((p) => !dbSlugs.has(p.slug));

  return [...publishedDbPosts, ...remainingFallback].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );
}

export async function getPublishedBlogPosts(): Promise<BlogPost[]> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return [...BLOG_POSTS].sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt)
    );
  }

  const { data, error } = await adminClient
    .from("blog_posts")
    .select("*")
    .order("published_at", { ascending: false });

  if (error || !data) {
    return [...BLOG_POSTS].sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt)
    );
  }

  return mergeBlogPostsWithFallback(data as AdminBlogPostRow[]);
}

export async function getPublishedBlogPostBySlug(
  slug: string
): Promise<BlogPost | null> {
  const posts = await getPublishedBlogPosts();
  return posts.find((p) => p.slug === slug) ?? null;
}

export async function getRelatedPublishedBlogPosts(
  currentSlug: string,
  limit = 3
): Promise<BlogPost[]> {
  const posts = await getPublishedBlogPosts();
  return posts.filter((p) => p.slug !== currentSlug).slice(0, limit);
}

export async function getAdminBlogPosts(): Promise<AdminBlogPostRow[]> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return [];
  }

  const { data, error } = await adminClient
    .from("blog_posts")
    .select("*")
    .order("published_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data as AdminBlogPostRow[];
}

export async function createAdminBlogPost(params: {
  actorUserId: string;
  input: BlogPostInput;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const parsed = BlogPostInputSchema.safeParse(params.input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid blog post input.",
    };
  }

  const v = parsed.data;
  const adminClient = createSupabaseAdminClient();

  const { data, error } = await adminClient
    .from("blog_posts")
    .insert({
      slug: v.slug,
      title: v.title,
      seo_title: v.seoTitle,
      meta_description: v.metaDescription,
      focus_keyword: v.focusKeyword,
      keywords: v.keywords,
      category: v.category,
      author: v.author,
      reading_time_minutes: v.readingTimeMinutes,
      cover_image_url: v.coverImageUrl,
      cover_image_alt: v.coverImageAlt || v.title,
      intro_paragraphs: v.introParagraphs,
      companies: v.companies,
      sections: v.sections,
      faqs: v.faqs,
      editorial_note: v.editorialNote,
      is_published: v.isPublished,
      published_at: v.publishedAt,
      created_by: params.actorUserId,
      updated_by: params.actorUserId,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "A blog post with this slug already exists." };
    }
    return { ok: false, error: error.message };
  }

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "blog_post_created",
    targetType: "blog_post",
    targetId: data.id,
    notes: `${v.title} (${v.isPublished ? "published" : "draft"})`,
  });

  return { ok: true, id: data.id };
}

export async function updateAdminBlogPost(params: {
  actorUserId: string;
  id: string;
  input: BlogPostInput;
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = BlogPostInputSchema.safeParse(params.input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid blog post input.",
    };
  }

  const v = parsed.data;
  const adminClient = createSupabaseAdminClient();

  const { error } = await adminClient
    .from("blog_posts")
    .update({
      slug: v.slug,
      title: v.title,
      seo_title: v.seoTitle,
      meta_description: v.metaDescription,
      focus_keyword: v.focusKeyword,
      keywords: v.keywords,
      category: v.category,
      author: v.author,
      reading_time_minutes: v.readingTimeMinutes,
      cover_image_url: v.coverImageUrl,
      cover_image_alt: v.coverImageAlt || v.title,
      intro_paragraphs: v.introParagraphs,
      companies: v.companies,
      sections: v.sections,
      faqs: v.faqs,
      editorial_note: v.editorialNote,
      is_published: v.isPublished,
      published_at: v.publishedAt,
      updated_by: params.actorUserId,
    })
    .eq("id", params.id);

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "A blog post with this slug already exists." };
    }
    return { ok: false, error: error.message };
  }

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "blog_post_updated",
    targetType: "blog_post",
    targetId: params.id,
    notes: `${v.title} (${v.isPublished ? "published" : "draft"})`,
  });

  return { ok: true };
}

export async function toggleAdminBlogPostPublish(params: {
  actorUserId: string;
  id: string;
  isPublished: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { error } = await adminClient
    .from("blog_posts")
    .update({
      is_published: params.isPublished,
      updated_by: params.actorUserId,
    })
    .eq("id", params.id);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "blog_post_publish_toggled",
    targetType: "blog_post",
    targetId: params.id,
    notes: params.isPublished ? "Published" : "Unpublished",
  });

  return { ok: true };
}

export async function deleteAdminBlogPost(params: {
  actorUserId: string;
  id: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { error } = await adminClient
    .from("blog_posts")
    .delete()
    .eq("id", params.id);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "blog_post_deleted",
    targetType: "blog_post",
    targetId: params.id,
  });

  return { ok: true };
}

export async function importStarterBlogPostsToDb(
  actorUserId: string
): Promise<{ ok: boolean; importedCount: number; error?: string }> {
  const adminClient = createSupabaseAdminClient();
  const { data: existing } = await adminClient
    .from("blog_posts")
    .select("slug");
  const existingSlugs = new Set((existing ?? []).map((r) => r.slug));

  const toInsert = BLOG_POSTS.filter((p) => !existingSlugs.has(p.slug)).map(
    (p) => ({
      slug: p.slug,
      title: p.title,
      seo_title: p.seoTitle,
      meta_description: p.metaDescription,
      focus_keyword: p.focusKeyword,
      keywords: p.keywords,
      category: p.category,
      author: p.author,
      reading_time_minutes: p.readingTimeMinutes,
      cover_image_url: p.coverImage.src,
      cover_image_alt: p.coverImage.alt,
      intro_paragraphs: p.introParagraphs,
      companies: p.companies,
      sections: p.sections,
      faqs: p.faqs,
      editorial_note: p.editorialNote,
      is_published: true,
      published_at: p.publishedAt,
      created_by: actorUserId,
      updated_by: actorUserId,
    })
  );

  if (toInsert.length === 0) {
    return { ok: true, importedCount: 0 };
  }

  const { error } = await adminClient.from("blog_posts").insert(toInsert);
  if (error) return { ok: false, importedCount: 0, error: error.message };

  await recordAuditLog({
    actorProfileId: actorUserId,
    action: "blog_starter_imported",
    targetType: "blog_post",
    notes: `Imported ${toInsert.length} starter article(s)`,
  });

  return { ok: true, importedCount: toInsert.length };
}
