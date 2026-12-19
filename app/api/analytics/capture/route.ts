import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { analyticsCaptureSchema } from "@/lib/validation/analytics";
import { captureAnalyticsEvent } from "@/modules/analytics/service";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = analyticsCaptureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  let profileId: string | null = null;
  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      profileId = user?.id ?? null;
    }
  } catch {
    profileId = null;
  }

  const result = await captureAnalyticsEvent(parsed.data, { profileId });
  return NextResponse.json({ ok: true, ...result }, { status: 202 });
}
