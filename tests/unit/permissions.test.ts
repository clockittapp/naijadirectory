import { describe, expect, it } from "vitest";
import {
  canAccessAdmin,
  canModerateSubmission,
  hasAtLeastRole,
  isFullAdmin,
  sanitizeProfileUpdateInput,
} from "@/lib/permissions/roles";

describe("Role & Permission Guards", () => {
  it("enforces role hierarchy accurately", () => {
    expect(hasAtLeastRole("member", "member")).toBe(true);
    expect(hasAtLeastRole("member", "founder")).toBe(false);
    expect(hasAtLeastRole("founder", "member")).toBe(true);
    expect(hasAtLeastRole("moderator", "founder")).toBe(true);
    expect(hasAtLeastRole("admin", "moderator")).toBe(true);
    expect(hasAtLeastRole(null, "member")).toBe(false);
  });

  it("restricts admin console access to moderators and admins", () => {
    expect(canAccessAdmin("member")).toBe(false);
    expect(canAccessAdmin("founder")).toBe(false);
    expect(canAccessAdmin("moderator")).toBe(true);
    expect(canAccessAdmin("admin")).toBe(true);
    expect(isFullAdmin("moderator")).toBe(false);
    expect(isFullAdmin("admin")).toBe(true);
  });

  it("prevents founders and moderators from approving their own submissions", () => {
    expect(
      canModerateSubmission({
        actorUserId: "user-1",
        actorRole: "moderator",
        submitterUserId: "user-1",
      })
    ).toBe(false);

    expect(
      canModerateSubmission({
        actorUserId: "user-1",
        actorRole: "admin",
        submitterUserId: "user-1",
      })
    ).toBe(false);

    expect(
      canModerateSubmission({
        actorUserId: "mod-1",
        actorRole: "moderator",
        submitterUserId: "founder-1",
      })
    ).toBe(true);
  });

  it("strips client-supplied role and id fields from profile updates", () => {
    const cleaned = sanitizeProfileUpdateInput({
      id: "spoofed-id",
      role: "admin",
      display_name: "Adaeze",
      bio: "Building in Lagos",
    });

    expect(cleaned).toEqual({
      display_name: "Adaeze",
      bio: "Building in Lagos",
    });
    expect("role" in cleaned).toBe(false);
    expect("id" in cleaned).toBe(false);
  });
});

