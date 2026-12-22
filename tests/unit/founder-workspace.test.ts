import { describe, expect, it } from "vitest";
import {
  founderProductEditSchema,
  founderProfileSchema,
  productUpdateSchema,
} from "@/lib/validation/founders";
import {
  getPublicFounderByUsername,
  getPublicFounders,
  toPublicFounderSummary,
} from "@/modules/founders/service";

describe("Founder Profile & Product Edit Validation", () => {
  it("validates founder profile fields and enforces username slug rules", () => {
    expect(
      founderProfileSchema.safeParse({
        displayName: "Adaeze Nwosu",
        username: "adaeze_builds",
        bio: "Building developer tools in Lagos.",
        location: "Lagos, Nigeria",
        websiteUrl: "https://adaeze.dev",
      }).success
    ).toBe(true);

    expect(
      founderProfileSchema.safeParse({
        displayName: "Adaeze",
        username: "Invalid Username!",
      }).success
    ).toBe(false);

    expect(
      founderProfileSchema.safeParse({
        displayName: "Adaeze",
        username: "ab",
      }).success
    ).toBe(false);
  });

  it("validates owned product edits and product updates", () => {
    expect(
      founderProductEditSchema.safeParse({
        productId: "550e8400-e29b-41d4-a716-446655440000",
        tagline: "Fast Naira treasury and payouts for SaaS teams.",
        shortDescription:
          "Automate vendor payouts and treasury reconciliation in Nigeria.",
        fullDescription:
          "A complete financial operations platform for Nigerian startups, agencies, and remote teams.",
        pricingModel: "freemium",
        availabilityStatus: "live",
        platforms: ["web", "api"],
      }).success
    ).toBe(true);

    expect(
      productUpdateSchema.safeParse({
        productId: "550e8400-e29b-41d4-a716-446655440000",
        title: "v2.0 Instant Payouts",
        body: "We shipped instant NIBSS transfers and webhook retries for all accounts.",
      }).success
    ).toBe(true);
  });
});

describe("Public Founder Privacy & Directory Effectiveness", () => {
  it("strips sensitive fields from public founder summaries", () => {
    const rawRow = {
      id: "u-1",
      username: "tunde_dev",
      display_name: "Tunde Dev",
      avatar_url: null,
      bio: "Engineer",
      location: "Abuja",
      website_url: null,
      social_links: { x: "tundedev" },
      is_verified: true,
      email: "private@example.com",
      role: "founder",
    };

    const publicProfile = toPublicFounderSummary(
      rawRow as Parameters<typeof toPublicFounderSummary>[0]
    );

    expect("email" in publicProfile).toBe(false);
    expect("role" in publicProfile).toBe(false);
    expect(publicProfile.username).toBe("tunde_dev");
    expect(publicProfile.is_verified).toBe(true);
  });

  it("retrieves founder directory and resolves unknown usernames to null", async () => {
    const founders = await getPublicFounders();
    expect(Array.isArray(founders)).toBe(true);

    if (founders[0]) {
      const existing = await getPublicFounderByUsername(founders[0].username);
      expect(existing?.username).toBe(founders[0].username);
    }

    const missing = await getPublicFounderByUsername("nonexistent_founder_xyz");
    expect(missing).toBeNull();
  });
});
