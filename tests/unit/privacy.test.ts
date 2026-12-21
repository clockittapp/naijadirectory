import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { dataDeletionRequestSchema } from "@/lib/validation/privacy";

describe("Privacy, Cookie Consent & Data Deletion", () => {
  it("validates data deletion requests and rejects invalid emails", () => {
    const valid = dataDeletionRequestSchema.parse({
      email: "founder@example.com",
      reason: "Remove my account and product listing",
    });
    expect(valid.email).toBe("founder@example.com");

    const invalid = dataDeletionRequestSchema.safeParse({
      email: "not-an-email",
    });
    expect(invalid.success).toBe(false);
  });

  it("enables RLS on data_deletion_requests in 0005_data_deletion_requests.sql", () => {
    const sql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0005_data_deletion_requests.sql"),
      "utf8"
    );
    expect(sql).toContain("create table if not exists public.data_deletion_requests");
    expect(sql).toContain("alter table public.data_deletion_requests enable row level security;");
    expect(sql).toContain("data_deletion_requests_select_own_or_admin");
  });

  it("does not include email in client analytics identify payload", () => {
    const providerSource = fs.readFileSync(
      path.resolve(process.cwd(), "components/analytics/analytics-provider.tsx"),
      "utf8"
    );
    expect(providerSource).toContain("hasAnalyticsConsent()");
    expect(providerSource).not.toContain("data.user.email");
  });

  it("requires confirmation, retention option, and deletion reason before submitting account deletion", () => {
    const formSource = fs.readFileSync(
      path.resolve(process.cwd(), "components/privacy/data-deletion-form.tsx"),
      "utf8"
    );
    expect(formSource).toContain("Are you sure you want to delete your account?");
    expect(formSource).toContain("Keep My Account");
    expect(formSource).toContain("Why do you want to delete your account?");
    expect(formSource).toContain("Yes, Delete My Account");
  });
});
