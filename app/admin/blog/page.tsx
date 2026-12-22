import Link from "next/link";
import { BookOpen, FileEdit } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getAdminBlogPosts } from "@/modules/blog/service";
import { BlogCmsClient } from "@/components/admin/blog-cms-client";

export default async function AdminBlogCmsPage() {
  await requireAdminPermission("manage_content");
  const posts = await getAdminBlogPosts();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Blog &amp; Editorial CMS
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Create, edit, publish, and manage NaijaDirectory blog articles,
            product spotlights, SEO metadata, and FAQs without touching code.
          </p>
        </div>

        <div className="inline-flex w-fit items-center rounded-full border border-border-subtle bg-surface p-1 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-deep px-3.5 py-1.5 font-semibold text-white">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Blog CMS
          </span>
          <Link
            href="/admin/content"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold text-ink-muted hover:text-ink transition-colors"
          >
            <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
            Site Sections
          </Link>
        </div>
      </div>

      <BlogCmsClient initialPosts={posts} />
    </div>
  );
}
