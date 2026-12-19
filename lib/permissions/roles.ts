import type { UserRole } from "@/types/domain";

const ROLE_HIERARCHY: Record<UserRole, number> = {
  member: 1,
  founder: 2,
  moderator: 3,
  admin: 4,
};

export function hasAtLeastRole(role: UserRole | null | undefined, required: UserRole): boolean {
  if (!role) return false;
  return ROLE_HIERARCHY[role] >= ROLE_HIERARCHY[required];
}

export function canAccessAdmin(role: UserRole | null | undefined): boolean {
  return hasAtLeastRole(role, "moderator");
}

export function isFullAdmin(role: UserRole | null | undefined): boolean {
  return role === "admin";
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
  if (params.actorUserId === params.submitterUserId && params.actorRole !== "admin") {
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

