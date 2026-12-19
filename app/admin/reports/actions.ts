"use server";

import { revalidatePath } from "next/cache";
import { requireAdminOrModeratorSession } from "@/modules/authentication/service";
import { resolveReport } from "@/modules/reports/service";

export async function resolveReportFormAction(formData: FormData) {
  const session = await requireAdminOrModeratorSession();
  const reportId = String(formData.get("reportId") ?? "");
  const status = formData.get("status") === "dismissed" ? "dismissed" : "resolved";

  if (!reportId) return;

  await resolveReport({
    actorUserId: session.userId,
    reportId,
    status,
  });

  revalidatePath("/admin/reports");
}
