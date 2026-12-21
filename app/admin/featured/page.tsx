import { requireAdminPermission } from "@/modules/authentication/service";
import { getFeaturedManagementData } from "@/modules/admin/featured";
import { FeaturedManagementClient } from "@/components/admin/featured-manager";

export default async function AdminFeaturedPage() {
  await requireAdminPermission("manage_featured");
  const { placements, publishedProducts } = await getFeaturedManagementData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Featured Products &amp; Spotlight
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Curate homepage featured listings, Product of the Day, and weekly
          editorial spotlights at no cost to founders.
        </p>
      </div>

      <FeaturedManagementClient
        placements={placements}
        publishedProducts={publishedProducts}
      />
    </div>
  );
}
