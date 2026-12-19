import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ReportInput } from "@/lib/validation/reports";

export interface ReportRecord {
  id: string;
  reporter_profile_id: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string | null;
  status: "open" | "in_review" | "resolved" | "dismissed";
  created_at: string;
}

export async function submitReport(
  userId: string,
  input: ReportInput
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const { error } = await supabase.from("reports").insert({
    reporter_profile_id: userId,
    target_type: input.targetType,
    target_id: input.targetId,
    reason: input.reason,
    details: input.details ?? null,
    status: "open",
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function getReportsQueue(): Promise<ReportRecord[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  return (data ?? []) as ReportRecord[];
}

export async function resolveReport(params: {
  actorUserId: string;
  reportId: string;
  status: "resolved" | "dismissed";
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();

  const { error } = await adminClient
    .from("reports")
    .update({
      status: params.status,
      resolved_by: params.actorUserId,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", params.reportId);

  if (error) {
    return { ok: false, error: error.message };
  }

  await adminClient.from("audit_logs").insert({
    actor_profile_id: params.actorUserId,
    action: `report_${params.status}`,
    target_type: "report",
    target_id: params.reportId,
    metadata: { status: params.status },
  });

  return { ok: true };
}
