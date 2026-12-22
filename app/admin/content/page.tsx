import Link from "next/link";
import { BookOpen, FileEdit } from "lucide-react";
import { requireAdminPermission } from "@/modules/authentication/service";
import { getSiteContentList } from "@/modules/admin/platform";
import { SiteContentClient } from "@/components/admin/content-client";

export default async function AdminContentPage() {
  await requireAdminPermission("manage_content");
  const sections = await getSiteContentList();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Website Content Management
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage homepage announcements, featured sections, promotional banners,
            FAQs, About page copy, and editorial notices.
          </p>
        </div>

        <div className="inline-flex w-fit items-center rounded-full border border-border-subtle bg-surface p-1 text-xs">
          <Link
            href="/admin/blog"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold text-ink-muted hover:text-ink transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Blog CMS
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-deep px-3.5 py-1.5 font-semibold text-white">
            <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
            Site Sections
          </span>
        </div>
      </div>

      <SiteContentClient sections={sections} />
    </div>
  );
}
