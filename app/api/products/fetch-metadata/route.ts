import { NextResponse } from "next/server";
import { getCurrentSession } from "@/modules/authentication/service";
import { fetchProductMetadataFromUrl } from "@/lib/metadata/fetch-product-metadata";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "You must be signed in to fetch product details." },
      { status: 401 }
    );
  }

  let body: { url?: unknown };
  try {
    body = (await request.json()) as { url?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (typeof body.url !== "string" || !body.url.trim()) {
    return NextResponse.json(
      { ok: false, error: "Please enter a website URL first." },
      { status: 400 }
    );
  }

  const result = await fetchProductMetadataFromUrl(body.url);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: 422 }
    );
  }

  return NextResponse.json({ ok: true, data: result.data });
}
