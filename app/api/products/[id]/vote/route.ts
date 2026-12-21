import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentSession } from "@/modules/authentication/service";
import { toggleProductVote } from "@/modules/community/service";

const productIdSchema = z.string().uuid("Invalid product ID.");

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Sign in to upvote products.", requiresAuth: true },
      { status: 401 }
    );
  }
  if (session.profile?.account_status === "suspended") {
    return NextResponse.json(
      { ok: false, error: "Your account is currently suspended." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const parsed = productIdSchema.safeParse(id);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid product ID." },
      { status: 400 }
    );
  }

  const result = await toggleProductVote(session.userId, parsed.data);
  if (!result.ok) {
    const status = result.error?.includes("own products") ? 403 : 400;
    return NextResponse.json(
      { ok: false, error: result.error ?? "Could not update vote." },
      { status }
    );
  }

  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath("/launches");

  return NextResponse.json({
    ok: true,
    voted: result.voted,
  });
}

