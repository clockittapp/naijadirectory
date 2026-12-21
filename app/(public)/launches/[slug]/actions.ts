"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSession } from "@/modules/authentication/service";
import { commentSchema } from "@/lib/validation/community";
import { postLaunchComment, toggleLaunchVote } from "@/modules/launches/service";

export interface LaunchVoteActionResult {
  ok: boolean;
  voted?: boolean;
  error?: string;
}

export interface LaunchCommentActionResult {
  ok: boolean;
  error?: string;
}

export async function voteLaunchAction(
  launchId: string,
  slug: string
): Promise<LaunchVoteActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false, error: "Please sign in to upvote this launch." };
  }
  if (session.profile?.account_status === "suspended") {
    return { ok: false, error: "Your account is currently suspended." };
  }
  if (!launchId) {
    return { ok: false, error: "Invalid launch." };
  }

  const result = await toggleLaunchVote(session.userId, launchId);
  if (result.ok) {
    revalidatePath(`/launches/${slug}`);
    revalidatePath("/launches");
  }
  return result;
}

export async function postCommentAction(
  launchId: string,
  slug: string,
  body: string,
  parentCommentId?: string
): Promise<LaunchCommentActionResult> {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false, error: "Please sign in to post a comment." };
  }
  if (session.profile?.account_status === "suspended") {
    return { ok: false, error: "Your account is currently suspended." };
  }

  const parsed = commentSchema.safeParse({
    launchId,
    body,
    parentCommentId: parentCommentId || undefined,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please enter a valid comment.",
    };
  }

  const result = await postLaunchComment(session.userId, parsed.data);
  if (result.ok) {
    revalidatePath(`/launches/${slug}`);
  }
  return result;
}
