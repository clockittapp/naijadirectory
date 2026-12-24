import { describe, expect, it } from "vitest";
import { DEV_PREVIEW_PRODUCT_DETAILS } from "@/modules/products/dev-preview";
import {
  filterAndSortProducts,
  isFeaturedPlacementCurrentlyActive,
} from "@/modules/products/queries";

describe("Directory Search, Filtering, and Pagination", () => {
  it("excludes non-published products from public results", () => {
    const withDraft = [
      ...DEV_PREVIEW_PRODUCT_DETAILS,
      {
        ...DEV_PREVIEW_PRODUCT_DETAILS[0],
        id: "draft-99",
        slug: "secret-draft",
        name: "Secret Draft App",
        publication_status: "draft" as const,
      },
    ];

    const result = filterAndSortProducts(withDraft, { q: "Secret Draft" });
    expect(result.total).toBe(0);
    expect(result.items).toHaveLength(0);
  });

  it("filters by search query, category, pricing, and platform together", () => {
    const result = filterAndSortProducts(DEV_PREVIEW_PRODUCT_DETAILS, {
      q: "payments",
      category: "fintech",
      pricing: "freemium",
      platform: "api",
    });

    expect(result.total).toBe(1);
    expect(result.items[0]?.slug).toBe("paystack");
  });

  it("sorts by most_upvoted and respects launching_now filter view", () => {
    const upvoted = filterAndSortProducts(DEV_PREVIEW_PRODUCT_DETAILS, {
      sort: "most_upvoted",
    });
    expect(upvoted.items[0]?.vote_count).toBeGreaterThanOrEqual(
      upvoted.items[1]?.vote_count ?? 0
    );

    const launching = filterAndSortProducts(DEV_PREVIEW_PRODUCT_DETAILS, {
      sort: "launching_now",
    });
    expect(launching.items.every((item) => item.is_launching_now)).toBe(true);
  });

  it("paginates results without loading the entire catalogue", () => {
    const page1 = filterAndSortProducts(DEV_PREVIEW_PRODUCT_DETAILS, {
      page: 1,
      pageSize: 2,
    });
    const page2 = filterAndSortProducts(DEV_PREVIEW_PRODUCT_DETAILS, {
      page: 2,
      pageSize: 2,
    });

    expect(page1.items).toHaveLength(2);
    expect(page2.items).toHaveLength(2);
    expect(page1.totalPages).toBe(3);
    expect(page1.items[0]?.id).not.toBe(page2.items[0]?.id);
  });

  it("evaluates active featured placement schedules accurately", () => {
    const now = new Date("2026-12-24T12:00:00Z");

    expect(
      isFeaturedPlacementCurrentlyActive(
        {
          is_active: true,
          starts_at: "2026-12-24T10:00:00Z",
          ends_at: null,
        },
        now
      )
    ).toBe(true);

    expect(
      isFeaturedPlacementCurrentlyActive(
        {
          is_active: false,
          starts_at: "2026-12-24T10:00:00Z",
          ends_at: null,
        },
        now
      )
    ).toBe(false);

    expect(
      isFeaturedPlacementCurrentlyActive(
        {
          is_active: true,
          starts_at: "2026-12-25T10:00:00Z",
          ends_at: null,
        },
        now
      )
    ).toBe(false);

    expect(
      isFeaturedPlacementCurrentlyActive(
        {
          is_active: true,
          starts_at: "2026-12-20T10:00:00Z",
          ends_at: "2026-12-23T10:00:00Z",
        },
        now
      )
    ).toBe(false);
  });
});
