import { NextResponse } from "next/server";
import { getPublicSupabaseEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { dataDeletionRequestSchema } from "@/lib/validation/privacy";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = dataDeletionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please provide a valid email.",
      },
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

  const supabaseEnv = getPublicSupabaseEnv();
  if (!supabaseEnv || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Database service is not configured." },
      { status: 503 }
    );
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("data_deletion_requests")
    .insert({
      profile_id: profileId,
      email: parsed.data.email,
      reason: parsed.data.reason ?? null,
      status: "pending",
    })
    .select("id")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Could not record deletion request. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, requestId: data.id }, { status: 201 });
}
