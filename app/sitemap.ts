import type { MetadataRoute } from "next";
import { buildCanonicalUrl } from "@/lib/seo";
import { getPublicFounders } from "@/modules/founders/service";
import { getPublicLaunches } from "@/modules/launches/service";
import { getPublishedBlogPosts } from "@/modules/blog/service";
import { getAllBlogPosts } from "@/modules/blog/posts";
import {
  fetchPublishedCatalog,
  getActiveCategories,
} from "@/modules/products/queries";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products, launches, founders, blogPosts] =
    await Promise.all([
      getActiveCategories(),
      fetchPublishedCatalog(),
      getPublicLaunches(),
      getPublicFounders(),
      getPublishedBlogPosts(),
    ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: buildCanonicalUrl("/"), changeFrequency: "daily", priority: 1.0 },
    { url: buildCanonicalUrl("/explore"), changeFrequency: "daily", priority: 0.9 },
    { url: buildCanonicalUrl("/launches"), changeFrequency: "daily", priority: 0.9 },
    { url: buildCanonicalUrl("/categories"), changeFrequency: "weekly", priority: 0.8 },
    { url: buildCanonicalUrl("/founders"), changeFrequency: "weekly", priority: 0.8 },
    { url: buildCanonicalUrl("/collections"), changeFrequency: "weekly", priority: 0.7 },
    { url: buildCanonicalUrl("/blog"), changeFrequency: "weekly", priority: 0.8 },
    { url: buildCanonicalUrl("/about"), changeFrequency: "monthly", priority: 0.5 },
    { url: buildCanonicalUrl("/guidelines"), changeFrequency: "monthly", priority: 0.6 },
    { url: buildCanonicalUrl("/privacy"), changeFrequency: "monthly", priority: 0.3 },
    { url: buildCanonicalUrl("/terms"), changeFrequency: "monthly", priority: 0.3 },
    { url: buildCanonicalUrl("/cookies"), changeFrequency: "monthly", priority: 0.3 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: buildCanonicalUrl(`/categories/${cat.slug}`),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: buildCanonicalUrl(`/products/${product.slug}`),
    ...(product.updated_at || product.published_at
      ? {
          lastModified: new Date(
            product.updated_at ?? product.published_at ?? Date.now()
          ),
        }
      : {}),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const launchRoutes: MetadataRoute.Sitemap = launches.map((launch) => ({
    url: buildCanonicalUrl(`/launches/${launch.slug}`),
    ...(launch.launch_date
      ? { lastModified: new Date(launch.launch_date) }
      : {}),
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const founderRoutes: MetadataRoute.Sitemap = founders.map((founder) => ({
    url: buildCanonicalUrl(`/founders/${founder.username}`),
    changeFrequency: "weekly",
    priority: 0.65,
  }));

  const blogRoutes: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: buildCanonicalUrl(`/blog/${post.slug}`),
    lastModified: new Date(`${post.updatedAt ?? post.publishedAt}T00:00:00Z`),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const blogRoutes: MetadataRoute.Sitemap = getAllBlogPosts().map((post) => ({
    url: buildCanonicalUrl(`/blog/${post.slug}`),
    lastModified: new Date(`${post.updatedAt ?? post.publishedAt}T00:00:00Z`),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...productRoutes,
    ...launchRoutes,
    ...founderRoutes,
    ...blogRoutes,
  ];
}
