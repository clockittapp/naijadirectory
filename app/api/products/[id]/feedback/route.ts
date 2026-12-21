import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { reviewSchema } from "@/lib/validation/community";
import { getCurrentSession } from "@/modules/authentication/service";
import { upsertProductReview } from "@/modules/community/service";

const productIdSchema = z.string().uuid("Invalid product ID.");

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      {
        ok: false,
        error: "Sign in to submit feedback on this product.",
        requiresAuth: true,
      },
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
  const idParsed = productIdSchema.safeParse(id);
  if (!idParsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid product ID." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const parsed = reviewSchema.safeParse({
      productId: idParsed.data,
      rating: Number(body.rating),
      title: body.title,
      body: body.body,
      usageContext: body.usageContext || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Invalid feedback input.",
        },
        { status: 400 }
      );
    }

    const result = await upsertProductReview(session.userId, parsed.data);
    if (!result.ok) {
      const status = result.error?.includes("own product") ? 403 : 400;
      return NextResponse.json(
        { ok: false, error: result.error ?? "Could not save feedback." },
        { status }
      );
    }

    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/products/[slug]", "page");

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed feedback payload." },
      { status: 400 }
    );
  }
}

