"use server";

import { revalidatePath } from "next/cache";
import { requireAdminPermission } from "@/modules/authentication/service";
import { isSuperAdmin } from "@/lib/permissions/roles";
import {
  updatePlatformSetting,
  updateRolePermissions,
} from "@/modules/admin/platform";
import type { AdminPermission } from "@/types/domain";

export async function updatePlatformSettingServerAction(params: {
  settingKey: string;
  valueJson: string;
}) {
  const session = await requireAdminPermission("manage_settings");
  const res = await updatePlatformSetting({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/settings");
    revalidatePath("/");
  }
  return res;
}

export async function updateRolePermissionsServerAction(params: {
  role: string;
  permissions: Record<AdminPermission, boolean>;
}) {
  const session = await requireAdminPermission("manage_admins");
  if (!isSuperAdmin(session.profile?.role)) {
    return {
      ok: false,
      error: "Only Super Admins can modify role permissions.",
    };
  }

  const res = await updateRolePermissions({
    actorUserId: session.userId,
    ...params,
  });

  if (res.ok) {
    revalidatePath("/admin/settings");
    revalidatePath("/admin");
  }
  return res;
}

