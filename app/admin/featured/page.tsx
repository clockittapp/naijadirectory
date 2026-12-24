import { requireAdminPermission } from "@/modules/authentication/service";
import { getFeaturedManagementData } from "@/modules/admin/featured";
import { getHomepageSponsoredSlotsForAdmin } from "@/modules/sponsored/service";
import { FeaturedManagementClient } from "@/components/admin/featured-manager";
import { SponsoredSlotEditor } from "@/components/admin/sponsored-slot-editor";

export default async function AdminFeaturedPage() {
  await requireAdminPermission("manage_featured");
  const [{ placements, publishedProducts }, sponsoredSlots] = await Promise.all([
    getFeaturedManagementData(),
    getHomepageSponsoredSlotsForAdmin(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Featured Products &amp; Spotlight
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage homepage Sponsored placement banners, featured listings,
          Product of the Day, and weekly editorial spotlights.
        </p>
      </div>

      <SponsoredSlotEditor initialSlots={sponsoredSlots} />

      <FeaturedManagementClient
        placements={placements}
        publishedProducts={publishedProducts}
      />
    </div>
  );
}
