import { describe, expect, it } from "vitest";
import {
  collectionSchema,
  commentSchema,
  founderResponseSchema,
  launchSubmissionSchema,
  reviewSchema,
} from "@/lib/validation/community";
import {
  canViewCollection,
  getPublicCollections,
  toggleFollowFounder,
} from "@/modules/community/service";
import { getLaunchBySlug, getPublicLaunches } from "@/modules/launches/service";

describe("Community & Launch Validation Schemas", () => {
  it("validates launch submissions and date format", () => {
    expect(
      launchSubmissionSchema.safeParse({
        productId: "550e8400-e29b-41d4-a716-446655440000",
        title: "Paystack Terminal 2.0",
        description:
          "Introducing faster offline card settlements and instant webhook notifications.",
        launchDate: "2026-12-20",
      }).success
    ).toBe(true);

    expect(
      launchSubmissionSchema.safeParse({
        productId: "550e8400-e29b-41d4-a716-446655440000",
        title: "Bad Date",
        description: "Testing invalid date format validation.",
        launchDate: "20-12-2026",
      }).success
    ).toBe(false);
  });

  it("enforces review rating bounds (1-5) and comment/collection rules", () => {
    expect(
      reviewSchema.safeParse({
        productId: "550e8400-e29b-41d4-a716-446655440000",
        rating: 5,
        title: "Reliable API",
        body: "We integrated their checkout in one afternoon and settlement has been solid.",
      }).success
    ).toBe(true);

    expect(
      reviewSchema.safeParse({
        productId: "550e8400-e29b-41d4-a716-446655440000",
        rating: 6,
        title: "Out of range",
        body: "Rating 6 must be rejected by server validation.",
      }).success
    ).toBe(false);

    expect(
      founderResponseSchema.safeParse({
        reviewId: "550e8400-e29b-41d4-a716-446655440000",
        founderResponse: "Thank you for the feedback!",
      }).success
    ).toBe(true);

    expect(
      commentSchema.safeParse({
        launchId: "550e8400-e29b-41d4-a716-446655440000",
        body: "Congrats on shipping!",
      }).success
    ).toBe(true);

    expect(
      collectionSchema.safeParse({
        name: "Best Nigerian DevTools",
        visibility: "private",
      }).success
    ).toBe(true);
  });
});

describe("Community Privacy & Abuse Guards", () => {
  it("prevents private collections from being exposed to non-owners", () => {
    expect(
      canViewCollection({
        visibility: "private",
        ownerProfileId: "owner-1",
        viewerUserId: null,
      })
    ).toBe(false);

    expect(
      canViewCollection({
        visibility: "private",
        ownerProfileId: "owner-1",
        viewerUserId: "other-user",
      })
    ).toBe(false);

    expect(
      canViewCollection({
        visibility: "private",
        ownerProfileId: "owner-1",
        viewerUserId: "owner-1",
      })
    ).toBe(true);

    expect(
      canViewCollection({
        visibility: "public",
        ownerProfileId: "owner-1",
        viewerUserId: null,
      })
    ).toBe(true);
  });

  it("blocks self-following", async () => {
    const res = await toggleFollowFounder("user-123", "user-123");
    expect(res.ok).toBe(false);
    expect(res.error).toContain("yourself");
  });

  it("retrieves public launches and collections cleanly", async () => {
    const launches = await getPublicLaunches();
    expect(Array.isArray(launches)).toBe(true);

    if (launches[0]) {
      const detail = await getLaunchBySlug(launches[0].slug);
      expect(detail.launch?.slug).toBe(launches[0].slug);
    }

    const missing = await getLaunchBySlug("non-existent-launch-xyz");
    expect(missing.launch).toBeNull();

    const collections = await getPublicCollections();
    expect(collections.every((c) => c.visibility === "public")).toBe(true);
  });
});
