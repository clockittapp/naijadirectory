"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import {
  createFeaturedPlacement,
  removeFeaturedPlacement,
  updateFeaturedPlacementOrder,
  type PlacementType,
} from "@/modules/admin/featured";
import {
  saveHomepageSponsoredSlots,
  type SponsoredSlotItem,
} from "@/modules/sponsored/service";

export async function createFeaturedServerAction(params: {
  productId: string;
  placementType: PlacementType;
  title?: string;
  note?: string;
  sortOrder?: number;
  startsAt?: string;
  endsAt?: string | null;
}) {
  const session = await requireAdminPermission("manage_featured");
  const res = await createFeaturedPlacement({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/featured");
    revalidatePath("/");
    revalidatePath("/explore");
  }
  return res;
}

export async function removeFeaturedServerAction(placementId: string) {
  const session = await requireAdminPermission("manage_featured");
  const res = await removeFeaturedPlacement({
    actorUserId: session.userId,
    placementId,
  });

  if (res.ok) {
    revalidatePath("/admin/featured");
    revalidatePath("/");
  }
  return res;
}

export async function updateFeaturedOrderServerAction(params: {
  placementId: string;
  sortOrder: number;
  isActive: boolean;
}) {
  const session = await requireAdminPermission("manage_featured");
  const res = await updateFeaturedPlacementOrder({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/featured");
    revalidatePath("/");
  }
  return res;
}

export async function saveSponsoredSlotsServerAction(
  items: SponsoredSlotItem[]
) {
  const session = await requireAdminPermission("manage_featured");
  const res = await saveHomepageSponsoredSlots({
    actorUserId: session.userId,
    items,
  });

  if (res.ok) {
    revalidatePath("/admin/featured");
    revalidatePath("/");
  }
  return res;
}
