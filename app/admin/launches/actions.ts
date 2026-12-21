"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import { updateAdminLaunch } from "@/modules/admin/launches";
import type { LaunchStatus } from "@/types/domain";

export async function updateLaunchServerAction(params: {
  launchId: string;
  status?: LaunchStatus;
  title?: string;
  description?: string;
  launchDate?: string | null;
  isFeatured?: boolean;
  bannerImageUrl?: string | null;
  adminNotes?: string | null;
}) {
  const session = await requireAdminPermission("manage_launches");
  const res = await updateAdminLaunch({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/launches");
    revalidatePath("/launches");
    revalidatePath("/");
  }
  return res;
}
