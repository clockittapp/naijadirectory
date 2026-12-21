import { requireAdminPermission } from "@/modules/authentication/service";
import { getAdminTaxonomyData } from "@/modules/admin/taxonomy";
import { CategoriesAndTagsClient } from "@/components/admin/categories-manager";

export default async function AdminCategoriesPage() {
  await requireAdminPermission("manage_categories");
  const { categories, tags } = await getAdminTaxonomyData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Categories &amp; Tags
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Organize Nigerian digital products into categories, subcategories, and
          tags. Categories in use cannot be deleted until products are
          reassigned.
        </p>
      </div>

      <CategoriesAndTagsClient categories={categories} tags={tags} />
    </div>
  );
}
