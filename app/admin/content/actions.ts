"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import { updateSiteContentSection } from "@/modules/admin/platform";

export async function updateSiteContentServerAction(params: {
  id: string;
  title: string;
  contentJson: string;
  isPublished: boolean;
}) {
  const session = await requireAdminPermission("manage_content");
  const res = await updateSiteContentSection({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/content");
    revalidatePath("/");
    revalidatePath("/about");
  }
  return res;
}
