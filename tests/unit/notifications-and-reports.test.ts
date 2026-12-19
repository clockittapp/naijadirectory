import { describe, expect, it } from "vitest";
import { sendTransactionalEmail } from "@/lib/email/resend";
import { reportSchema } from "@/lib/validation/reports";
import { DEFAULT_NOTIFICATION_PREFERENCES } from "@/modules/notifications/service";

describe("Notifications, Email Adapter & Reporting", () => {
  it("validates abuse/content report payloads", () => {
    expect(
      reportSchema.safeParse({
        targetType: "product",
        targetId: "550e8400-e29b-41d4-a716-446655440000",
        reason: "fake_or_misleading",
        details: "Domain redirects to an unrelated store.",
      }).success
    ).toBe(true);

    expect(
      reportSchema.safeParse({
        targetType: "unknown",
        targetId: "not-a-uuid",
        reason: "spam",
      }).success
    ).toBe(false);
  });

  it("provides safe opt-in defaults for platform announcements", () => {
    expect(DEFAULT_NOTIFICATION_PREFERENCES.email_platform_announcements).toBe(
      false
    );
    expect(DEFAULT_NOTIFICATION_PREFERENCES.email_product_updates).toBe(true);
  });

  it("gracefully skips Resend email sending when RESEND_API_KEY is unset", async () => {
    const prev = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;

    const result = await sendTransactionalEmail({
      to: "founder@example.ng",
      subject: "Test",
      html: "<p>Hello</p>",
    });

    expect(result.sent).toBe(false);
    expect(result.reason).toContain("RESEND_API_KEY");

    if (prev !== undefined) process.env.RESEND_API_KEY = prev;
  });
});
