import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const outboundEventSchema = z.object({
  productId: z.string().min(1),
  referrer: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = outboundEventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ recorded: false, mode: "preview" });
    }

    // Privacy-conscious pseudonymous visitor key (no raw IP stored)
    const userAgent = request.headers.get("user-agent") ?? "unknown";
    const dayBucket = new Date().toISOString().slice(0, 10);
    const visitorKey = crypto
      .createHash("sha256")
      .update(`${dayBucket}:${userAgent}`)
      .digest("hex")
      .slice(0, 24);

    // Only attempt DB insert for valid UUID product IDs
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(parsed.data.productId)) {
      return NextResponse.json({ recorded: false, mode: "preview" });
    }

    const { error } = await supabase.from("product_events").insert({
      product_id: parsed.data.productId,
      event_type: "outbound_click",
      visitor_key: visitorKey,
      referrer: parsed.data.referrer ?? null,
    });

    if (error) {
      return NextResponse.json({ recorded: false }, { status: 202 });
    }

    return NextResponse.json({ recorded: true });
  } catch {
    return NextResponse.json({ error: "Malformed request" }, { status: 400 });
  }
}
