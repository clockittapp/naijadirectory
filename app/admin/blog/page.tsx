import { requireAdminPermission } from "@/modules/authentication/service";
import { getAdminBlogPosts } from "@/modules/blog/service";
import { BlogCmsClient } from "@/components/admin/blog-cms-client";

export default async function AdminBlogCmsPage() {
  await requireAdminPermission("manage_content");
  const posts = await getAdminBlogPosts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Blog &amp; Editorial CMS
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Create, edit, publish, and manage NaijaDirectory blog articles,
          product spotlights, SEO metadata, and FAQs without touching code.
        </p>
      </div>

      <BlogCmsClient initialPosts={posts} />
    </div>
  );
}
