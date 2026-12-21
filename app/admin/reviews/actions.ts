"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import { moderateReviewAction } from "@/modules/admin/reviews";

export async function reviewModerationServerAction(params: {
  reviewId: string;
  decision: "approve" | "reject" | "hide" | "flag" | "unflag" | "delete";
  note?: string;
}) {
  const session = await requireAdminPermission("moderate_reviews");
  const res = await moderateReviewAction({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/reviews");
    revalidatePath("/admin");
  }
  return res;
}

