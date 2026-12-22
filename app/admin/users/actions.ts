"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import { isSuperAdmin } from "@/lib/permissions/roles";
import {
  resolveOwnershipClaim,
  updateUserAccountStatus,
  updateUserRole,
} from "@/modules/admin/users";
import type { UserRole } from "@/types/domain";

export async function userStatusServerAction(params: {
  targetUserId: string;
  action: "suspend" | "reactivate" | "verify" | "unverify";
  reason?: string;
}) {
  const session = await requireAdminPermission("manage_users");
  const res = await updateUserAccountStatus({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/users");
    revalidatePath("/admin");
    revalidatePath("/profile");
    revalidatePath("/founders", "layout");
  }
  return res;
}

export async function userRoleServerAction(params: {
  targetUserId: string;
  newRole: UserRole;
}) {
  const session = await requireAdminPermission("manage_admins");
  if (!isSuperAdmin(session.profile?.role)) {
    return { ok: false, error: "Only Super Admins can change user roles." };
  }

  const res = await updateUserRole({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/users");
    revalidatePath("/admin/settings");
  }
  return res;
}

export async function ownershipClaimServerAction(params: {
  claimId: string;
  decision: "verified" | "rejected";
  notes?: string;
}) {
  const session = await requireAdminPermission("manage_users");
  const res = await resolveOwnershipClaim({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/users");
    revalidatePath("/admin/products");
    revalidatePath("/admin");
  }
  return res;
}

