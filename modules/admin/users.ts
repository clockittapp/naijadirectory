import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { dispatchAdminNotification, recordAuditLog } from "@/modules/admin/audit";
import type { AccountStatus, UserRole, VerificationStatus } from "@/types/domain";

export interface AdminUserRow {
  id: string;
  username: string;
  display_name: string;
  email: string | null;
  role: UserRole;
  account_status: AccountStatus;
  is_verified: boolean;
  location: string | null;
  submittedProductsCount: number;
  ownedProductsCount: number;
  last_active_at: string | null;
  created_at: string;
}

export interface OwnershipClaimRow {
  id: string;
  product_id: string;
  profile_id: string | null;
  verification_type: string;
  status: VerificationStatus;
  evidence_reference: string | null;
  created_at: string;
  reviewed_at: string | null;
  productName: string;
  productSlug: string;
  claimantName: string;
  claimantUsername: string;
}

export async function getAdminUsersList(query: {
  search?: string;
  role?: UserRole | "all";
  status?: AccountStatus | "all";
  page?: number;
  pageSize?: number;
}): Promise<{ items: AdminUserRow[]; total: number; page: number; pageSize: number }> {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(5, query.pageSize ?? 15));

  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return { items: [], total: 0, page, pageSize };
  }

  let q = adminClient
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  if (query.role && query.role !== "all") {
    q = q.eq("role", query.role);
  }
  if (query.status && query.status !== "all") {
    q = q.eq("account_status", query.status);
  }

  const [profilesRes, authUsersRes, submissionsRes, ownersRes] = await Promise.all([
    q,
    adminClient.auth.admin.listUsers({ perPage: 500 }),
    adminClient.from("product_submissions").select("submitted_by"),
    adminClient.from("product_owners").select("profile_id"),
  ]);

  const emailMap = new Map<string, string>();
  const lastSignInMap = new Map<string, string | null>();
  for (const u of authUsersRes.data?.users ?? []) {
    if (u.email) emailMap.set(u.id, u.email);
    lastSignInMap.set(u.id, u.last_sign_in_at ?? null);
  }

  const subCounts = new Map<string, number>();
  for (const s of submissionsRes.data ?? []) {
    const uid = s.submitted_by as string;
    subCounts.set(uid, (subCounts.get(uid) ?? 0) + 1);
  }

  const ownCounts = new Map<string, number>();
  for (const o of ownersRes.data ?? []) {
    const uid = o.profile_id as string;
    ownCounts.set(uid, (ownCounts.get(uid) ?? 0) + 1);
  }

  let rows: AdminUserRow[] = (profilesRes.data ?? []).map((p) => ({
    id: p.id as string,
    username: p.username as string,
    display_name: p.display_name as string,
    email: emailMap.get(p.id as string) ?? null,
    role: p.role as UserRole,
    account_status: (p.account_status as AccountStatus) ?? "active",
    is_verified: Boolean(p.is_verified),
    location: (p.location as string | null) ?? null,
    submittedProductsCount: subCounts.get(p.id as string) ?? 0,
    ownedProductsCount: ownCounts.get(p.id as string) ?? 0,
    last_active_at:
      (p.last_active_at as string | null) ??
      lastSignInMap.get(p.id as string) ??
      null,
    created_at: p.created_at as string,
  }));

  if (query.search && query.search.trim()) {
    const term = query.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.display_name.toLowerCase().includes(term) ||
        r.username.toLowerCase().includes(term) ||
        (r.email ?? "").toLowerCase().includes(term)
    );
  }

  const total = rows.length;
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    total,
    page,
    pageSize,
  };
}

export async function getOwnershipClaimsList(
  statusFilter?: VerificationStatus | "all"
): Promise<OwnershipClaimRow[]> {
  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return [];
  }

  let q = adminClient
    .from("verification_records")
    .select(
      `
      id, product_id, profile_id, verification_type, status, evidence_reference, created_at, reviewed_at,
      product:product_id (name, slug),
      claimant:profile_id (display_name, username)
    `
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (statusFilter && statusFilter !== "all") {
    q = q.eq("status", statusFilter);
  }

  const { data } = await q;
  return (data ?? []).map((row) => {
    const prod = Array.isArray(row.product) ? row.product[0] : row.product;
    const claimant = Array.isArray(row.claimant) ? row.claimant[0] : row.claimant;
    return {
      id: row.id as string,
      product_id: row.product_id as string,
      profile_id: (row.profile_id as string | null) ?? null,
      verification_type: row.verification_type as string,
      status: row.status as VerificationStatus,
      evidence_reference: (row.evidence_reference as string | null) ?? null,
      created_at: row.created_at as string,
      reviewed_at: (row.reviewed_at as string | null) ?? null,
      productName: (prod as { name?: string } | null)?.name ?? "Product",
      productSlug: (prod as { slug?: string } | null)?.slug ?? "",
      claimantName:
        (claimant as { display_name?: string } | null)?.display_name ?? "User",
      claimantUsername:
        (claimant as { username?: string } | null)?.username ?? "user",
    };
  });
}

export async function updateUserAccountStatus(params: {
  actorUserId: string;
  targetUserId: string;
  action: "suspend" | "reactivate" | "verify" | "unverify";
  reason?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (params.actorUserId === params.targetUserId && params.action === "suspend") {
    return { ok: false, error: "You cannot suspend your own account." };
  }

  const adminClient = createSupabaseAdminClient();
  let updatePayload: Record<string, unknown> = {};

  if (params.action === "suspend") {
    updatePayload = {
      account_status: "suspended",
      suspended_reason: params.reason ?? "Suspended by administrator",
      suspended_at: new Date().toISOString(),
    };
  } else if (params.action === "reactivate") {
    updatePayload = {
      account_status: "active",
      suspended_reason: null,
      suspended_at: null,
    };
  } else if (params.action === "verify") {
    updatePayload = { is_verified: true };
  } else if (params.action === "unverify") {
    updatePayload = { is_verified: false };
  }

  const { error } = await adminClient
    .from("profiles")
    .update(updatePayload)
    .eq("id", params.targetUserId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: `user_${params.action}`,
    targetType: "profile",
    targetId: params.targetUserId,
    notes: params.reason ?? null,
  });

  return { ok: true };
}

export async function updateUserRole(params: {
  actorUserId: string;
  targetUserId: string;
  newRole: UserRole;
}): Promise<{ ok: boolean; error?: string }> {
  if (params.actorUserId === params.targetUserId) {
    return { ok: false, error: "You cannot change your own role." };
  }

  const adminClient = createSupabaseAdminClient();
  const { data: current } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", params.targetUserId)
    .maybeSingle();

  const { error } = await adminClient
    .from("profiles")
    .update({ role: params.newRole })
    .eq("id", params.targetUserId);

  if (error) return { ok: false, error: error.message };

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: "user_role_changed",
    targetType: "profile",
    targetId: params.targetUserId,
    previousStatus: (current?.role as string | undefined) ?? null,
    newStatus: params.newRole,
  });

  return { ok: true };
}

export async function resolveOwnershipClaim(params: {
  actorUserId: string;
  claimId: string;
  decision: "verified" | "rejected";
  notes?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const adminClient = createSupabaseAdminClient();

  const { data: claim } = await adminClient
    .from("verification_records")
    .select("id, product_id, profile_id, status, product:product_id(name, slug)")
    .eq("id", params.claimId)
    .maybeSingle();

  if (!claim) return { ok: false, error: "Ownership claim not found." };
  if (!claim.profile_id) {
    return { ok: false, error: "Claim has no associated user profile." };
  }

  const { error } = await adminClient
    .from("verification_records")
    .update({
      status: params.decision,
      reviewed_by: params.actorUserId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", params.claimId);

  if (error) return { ok: false, error: error.message };

  if (params.decision === "verified") {
    // Grant verified ownership while preserving original product record & history
    await adminClient.from("product_owners").upsert(
      {
        product_id: claim.product_id,
        profile_id: claim.profile_id,
        ownership_role: "owner",
        verification_status: "verified",
      },
      { onConflict: "product_id,profile_id" }
    );

    await adminClient
      .from("products")
      .update({ verification_status: "verified" })
      .eq("id", claim.product_id);

    // Upgrade member to founder if not already founder/mod/admin
    const { data: profile } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", claim.profile_id)
      .maybeSingle();
    if (profile?.role === "member") {
      await adminClient
        .from("profiles")
        .update({ role: "founder", is_verified: true })
        .eq("id", claim.profile_id);
    }
  }

  const prod = Array.isArray(claim.product) ? claim.product[0] : claim.product;
  const productName = (prod as { name?: string } | null)?.name ?? "Product";

  await recordAuditLog({
    actorProfileId: params.actorUserId,
    action: `ownership_claim_${params.decision}`,
    targetType: "verification_record",
    targetId: params.claimId,
    previousStatus: claim.status as string,
    newStatus: params.decision,
    notes: params.notes ?? null,
    metadata: { product_id: claim.product_id, claimant_id: claim.profile_id },
  });

  await dispatchAdminNotification({
    recipientProfileId: claim.profile_id as string,
    type: `ownership_claim_${params.decision}`,
    title: `Ownership claim ${params.decision}: ${productName}`,
    body:
      params.notes?.trim() ||
      `Your ownership claim for ${productName} was ${params.decision}.`,
    targetUrl: "/dashboard/products",
    templateKey: "ownership_claim_decision",
    templateVars: {
      product_name: productName,
      decision: params.decision,
      review_notes: params.notes?.trim() ?? "",
    },
  });

  return { ok: true };
}
