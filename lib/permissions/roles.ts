import type { AdminPermission, UserRole } from "@/types/domain";

const ROLE_HIERARCHY: Record<UserRole, number> = {
  member: 1,
  founder: 2,
  moderator: 3,
  admin: 4,
  super_admin: 5,
};

export const DEFAULT_ROLE_PERMISSIONS: Record<
  "moderator" | "admin" | "super_admin",
  Record<AdminPermission, boolean>
> = {
  moderator: {
    view_overview: true,
    manage_submissions: true,
    publish_products: false,
    manage_products: false,
    moderate_reviews: true,
    manage_users: false,
    manage_categories: false,
    manage_featured: false,
    manage_launches: false,
    view_analytics: true,
    manage_notifications: false,
    manage_content: false,
    manage_settings: false,
    view_logs: false,
    manage_admins: false,
  },
  admin: {
    view_overview: true,
    manage_submissions: true,
    publish_products: true,
    manage_products: true,
    moderate_reviews: true,
    manage_users: true,
    manage_categories: true,
    manage_featured: true,
    manage_launches: true,
    view_analytics: true,
    manage_notifications: true,
    manage_content: true,
    manage_settings: true,
    view_logs: true,
    manage_admins: false,
  },
  super_admin: {
    view_overview: true,
    manage_submissions: true,
    publish_products: true,
    manage_products: true,
    moderate_reviews: true,
    manage_users: true,
    manage_categories: true,
    manage_featured: true,
    manage_launches: true,
    view_analytics: true,
    manage_notifications: true,
    manage_content: true,
    manage_settings: true,
    view_logs: true,
    manage_admins: true,
  },
};

export function hasAtLeastRole(
  role: UserRole | null | undefined,
  required: UserRole
): boolean {
  if (!role) return false;
  return ROLE_HIERARCHY[role] >= ROLE_HIERARCHY[required];
}

export function canAccessAdmin(role: UserRole | null | undefined): boolean {
  return hasAtLeastRole(role, "moderator");
}

export function isFullAdmin(role: UserRole | null | undefined): boolean {
  return role === "admin" || role === "super_admin";
}

export function isSuperAdmin(role: UserRole | null | undefined): boolean {
  return role === "super_admin";
}

export function hasAdminPermission(
  role: UserRole | null | undefined,
  permission: AdminPermission,
  overrides?: Partial<Record<AdminPermission, boolean>> | null
): boolean {
  if (!role || !canAccessAdmin(role)) return false;
  if (role === "super_admin") return true;
  if (overrides && typeof overrides[permission] === "boolean") {
    return Boolean(overrides[permission]);
  }
  const roleKey = role === "admin" ? "admin" : "moderator";
  return DEFAULT_ROLE_PERMISSIONS[roleKey][permission] ?? false;
}

/**
 * Enforces PRD Section 6 #21 & 10.2:
 * Founders/submitters cannot approve or moderate their own submissions.
 */
export function canModerateSubmission(params: {
  actorUserId: string;
  actorRole: UserRole;
  submitterUserId: string;
}): boolean {
  if (!canAccessAdmin(params.actorRole)) {
    return false;
  }
  if (params.actorUserId === params.submitterUserId && !isFullAdmin(params.actorRole)) {
    return false;
  }
  return params.actorUserId !== params.submitterUserId;
}

/**
 * Validates that a client-supplied payload cannot escalate a user's role.
 */
export function sanitizeProfileUpdateInput<T extends Record<string, unknown>>(
  input: T
): Omit<T, "role" | "id"> {
  const copy = { ...input };
  delete copy.role;
  delete copy.id;
  return copy;
}
