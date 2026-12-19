import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPostHogEnv } from "@/lib/env";
import { analyticsCaptureSchema } from "@/lib/validation/analytics";

const mockInsert = vi.fn().mockResolvedValue({ error: null });
const mockFrom = vi.fn(() => ({ insert: mockInsert }));

vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    from: mockFrom,
  })),
}));

import { captureAnalyticsEvent } from "@/modules/analytics/service";

describe("PostHog + Supabase Analytics Integration", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllGlobals();
  });

  it("enables RLS on analytics_events in 0004_posthog_analytics.sql", () => {
    const sql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/0004_posthog_analytics.sql"),
      "utf8"
    );
    expect(sql).toContain("create table if not exists public.analytics_events");
    expect(sql).toContain("alter table public.analytics_events enable row level security;");
    expect(sql).toContain("analytics_events_admin_select");
  });

  it("validates analytics capture payloads with defaults", () => {
    const parsed = analyticsCaptureSchema.parse({
      eventName: "$pageview",
      distinctId: "anon-123",
      path: "/products/paystack",
    });

    expect(parsed.source).toBe("web");
    expect(parsed.properties).toEqual({});
    expect(parsed.userProperties).toEqual({});
  });

  it("returns null from getPostHogEnv when key is missing and normalizes host when set", () => {
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    expect(getPostHogEnv()).toBeNull();

    process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key";
    process.env.NEXT_PUBLIC_POSTHOG_HOST = "https://eu.i.posthog.com/";
    expect(getPostHogEnv()).toEqual({
      key: "phc_test_key",
      host: "https://eu.i.posthog.com",
    });
  });

  it("stores events in Supabase analytics_events and product_events without requiring PostHog keys", async () => {
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const parsed = analyticsCaptureSchema.parse({
      eventName: "product_outbound_click",
      distinctId: "visitor-1",
      productId: "11111111-1111-4111-8111-111111111111",
      productEventType: "outbound_click",
      properties: { placement: "card" },
    });

    const result = await captureAnalyticsEvent(parsed, { profileId: "user-1" });

    expect(result).toEqual({
      storedInSupabase: true,
      storedProductEvent: true,
      forwardedToPostHog: false,
    });
    expect(mockFrom).toHaveBeenCalledWith("analytics_events");
    expect(mockFrom).toHaveBeenCalledWith("product_events");
  });

  it("forwards events to PostHog when NEXT_PUBLIC_POSTHOG_KEY is configured", async () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key";
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    const parsed = analyticsCaptureSchema.parse({
      eventName: "$pageview",
      distinctId: "visitor-2",
      path: "/",
    });

    const result = await captureAnalyticsEvent(parsed);

    expect(result.storedInSupabase).toBe(true);
    expect(result.forwardedToPostHog).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("https://us.i.posthog.com/capture/");
  });
});
