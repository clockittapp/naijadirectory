import { requireAdminPermission } from "@/modules/authentication/service";
import { getFeaturedManagementData } from "@/modules/admin/featured";
import { getHomepageSponsoredSlotForAdmin } from "@/modules/sponsored/service";
import { FeaturedManagementClient } from "@/components/admin/featured-manager";
import { SponsoredSlotEditor } from "@/components/admin/sponsored-slot-editor";

export default async function AdminFeaturedPage() {
  await requireAdminPermission("manage_featured");
  const [{ placements, publishedProducts }, sponsoredSlot] = await Promise.all([
    getFeaturedManagementData(),
    getHomepageSponsoredSlotForAdmin(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Featured Products &amp; Spotlight
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage the homepage Sponsored placement banner, featured listings,
          Product of the Day, and weekly editorial spotlights.
        </p>
      </div>

      <SponsoredSlotEditor initialSlot={sponsoredSlot} />

      <FeaturedManagementClient
        placements={placements}
        publishedProducts={publishedProducts}
      />
    </div>
  );
}
