import { describe, expect, it } from "vitest";
import {
  DEFAULT_SPONSORED_SLOT,
  parseSponsoredContent,
  SponsoredSlotItemSchema,
} from "@/modules/sponsored/service";

describe("sponsored placements service helpers", () => {
  it("parses legacy single-object site_content into a one-item array", () => {
    const items = parseSponsoredContent(
      {
        badgeText: "Sponsored",
        labelText: "Partner",
        title: "Acme Pay",
        description: "Fast payment APIs for Nigerian teams.",
        logoUrl: "/images/acme.png",
        ctaLabel: "Visit Acme",
        ctaUrl: "https://acme.ng",
      },
      true
    );

    expect(items).toHaveLength(1);
    expect(items[0].id).toBe(DEFAULT_SPONSORED_SLOT.id);
    expect(items[0].title).toBe("Acme Pay");
    expect(items[0].isActive).toBe(true);
  });

  it("parses multi-item arrays and preserves an intentionally empty list", () => {
    expect(parseSponsoredContent({ items: [] }, false)).toEqual([]);

    const items = parseSponsoredContent(
      {
        items: [
          {
            id: "slot-1",
            badgeText: "Sponsored",
            labelText: "Featured",
            title: "First App",
            description: "First promoted app description.",
            logoUrl: "/images/one.png",
            ctaLabel: "Open",
            ctaUrl: "https://one.ng",
            isActive: true,
          },
          {
            id: "slot-2",
            badgeText: "Ad",
            labelText: "Partner",
            title: "Second App",
            description: "Second promoted app description.",
            logoUrl: "https://two.ng/logo.png",
            ctaLabel: "Try",
            ctaUrl: "/products/two",
            isActive: false,
          },
        ],
      },
      true
    );

    expect(items).toHaveLength(2);
    expect(items[0].isActive).toBe(true);
    expect(items[1].isActive).toBe(false);
  });

  it("validates URLs and required fields with SponsoredSlotItemSchema", () => {
    const valid = SponsoredSlotItemSchema.safeParse({
      ...DEFAULT_SPONSORED_SLOT,
    });
    expect(valid.success).toBe(true);

    const badUrl = SponsoredSlotItemSchema.safeParse({
      ...DEFAULT_SPONSORED_SLOT,
      ctaUrl: "javascript:alert(1)",
    });
    expect(badUrl.success).toBe(false);

    const emptyTitle = SponsoredSlotItemSchema.safeParse({
      ...DEFAULT_SPONSORED_SLOT,
      title: "",
    });
    expect(emptyTitle.success).toBe(false);
  });
});
