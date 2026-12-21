import { NextResponse } from "next/server";
import { getCurrentSession } from "@/modules/authentication/service";
import { canAccessAdmin } from "@/lib/permissions/roles";
import {
  buildAnalyticsCsv,
  getPlatformAnalyticsReport,
} from "@/modules/admin/analytics";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !canAccessAdmin(session.profile?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const report = await getPlatformAnalyticsReport();
  const csv = buildAnalyticsCsv(report);
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="naijadirectory-analytics-${dateStamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

