import { requireAdminPermission } from "@/modules/authentication/service";
import { getSiteContentList } from "@/modules/admin/platform";
import { SiteContentClient } from "@/components/admin/content-client";

export default async function AdminContentPage() {
  await requireAdminPermission("manage_content");
  const sections = await getSiteContentList();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Website Content Management
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage homepage announcements, featured sections, promotional banners,
          FAQs, About page copy, and editorial notices.
        </p>
      </div>

      <SiteContentClient sections={sections} />
    </div>
  );
}
