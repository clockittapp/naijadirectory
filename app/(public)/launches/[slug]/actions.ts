"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedSession } from "@/modules/authentication/service";
import { commentSchema } from "@/lib/validation/community";
import { postLaunchComment, toggleLaunchVote } from "@/modules/launches/service";

export async function voteLaunchAction(formData: FormData) {
  const session = await requireAuthenticatedSession();
  const launchId = String(formData.get("launchId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  if (!launchId) return;

  await toggleLaunchVote(session.userId, launchId);
  revalidatePath(`/launches/${slug}`);
  revalidatePath("/launches");
}

export async function postCommentAction(formData: FormData) {
  const session = await requireAuthenticatedSession();
  const slug = String(formData.get("slug") ?? "");

  const parsed = commentSchema.safeParse({
    launchId: formData.get("launchId"),
    body: formData.get("body"),
    parentCommentId: formData.get("parentCommentId") || undefined,
  });

  if (!parsed.success) return;

  await postLaunchComment(session.userId, parsed.data);
  revalidatePath(`/launches/${slug}`);
}
