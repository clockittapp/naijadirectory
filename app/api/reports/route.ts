import { NextResponse } from "next/server";
import { reportSchema } from "@/lib/validation/reports";
import { getCurrentSession } from "@/modules/authentication/service";
import { submitReport } from "@/modules/reports/service";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (session.profile?.account_status === "suspended") {
    return NextResponse.json(
      { error: "Your account is currently suspended." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid report" },
        { status: 400 }
      );
    }

    const result = await submitReport(session.userId, parsed.data);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }

    return NextResponse.json({ submitted: true });
  } catch {
    return NextResponse.json({ error: "Malformed request" }, { status: 400 });
  }
}
