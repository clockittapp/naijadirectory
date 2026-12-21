import { NextResponse } from "next/server";
import { getCurrentSession } from "@/modules/authentication/service";
import { canAccessAdmin } from "@/lib/permissions/roles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session || !canAccessAdmin(session.profile?.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return NextResponse.json({ results: [] });
  }

  const pattern = `%${q}%`;

  const [productsRes, usersRes, submissionsRes] = await Promise.all([
    adminClient
      .from("products")
      .select("id, name, tagline, publication_status")
      .ilike("name", pattern)
      .limit(5),
    adminClient
      .from("profiles")
      .select("id, display_name, username, role")
      .or(`display_name.ilike.${pattern},username.ilike.${pattern}`)
      .limit(5),
    adminClient
      .from("product_submissions")
      .select("id, status, submitted_payload")
      .limit(40),
  ]);

  const results: {
    type: "product" | "submission" | "user" | "review";
    id: string;
    title: string;
    subtitle: string;
    href: string;
  }[] = [];

  for (const p of productsRes.data ?? []) {
    results.push({
      type: "product",
      id: p.id as string,
      title: p.name as string,
      subtitle: `${p.publication_status} · ${p.tagline}`,
      href: `/admin/products/${p.id}`,
    });
  }

  const lower = q.toLowerCase();
  for (const s of submissionsRes.data ?? []) {
    const payload = s.submitted_payload as Record<string, unknown>;
    const name = String(payload?.name ?? "");
    if (name.toLowerCase().includes(lower)) {
      results.push({
        type: "submission",
        id: s.id as string,
        title: name,
        subtitle: `Submission (${s.status})`,
        href: `/admin/submissions/${s.id}`,
      });
      if (results.length >= 12) break;
    }
  }

  for (const u of usersRes.data ?? []) {
    results.push({
      type: "user",
      id: u.id as string,
      title: u.display_name as string,
      subtitle: `@${u.username} · ${u.role}`,
      href: `/admin/users?search=${encodeURIComponent(u.username as string)}`,
    });
  }

  return NextResponse.json({ results: results.slice(0, 12) });
}

