import { describe, expect, it } from "vitest";
import {
  filterNavItems,
  GO_CHORD_MAP,
  KEYBOARD_NAV_ITEMS,
} from "@/components/layout/keyboard-navigation";

describe("keyboard navigation configuration", () => {
  it("maps every g-chord shortcut to a matching navigation item", () => {
    const hrefSet = new Set(KEYBOARD_NAV_ITEMS.map((item) => item.href));

    for (const [chordKey, href] of Object.entries(GO_CHORD_MAP)) {
      expect(chordKey).toMatch(/^[a-z]$/);
      expect(hrefSet.has(href)).toBe(true);
    }

    expect(GO_CHORD_MAP.h).toBe("/");
    expect(GO_CHORD_MAP.e).toBe("/explore");
    expect(GO_CHORD_MAP.s).toBe("/dashboard/products/new");
  });

  it("filters navigation items by label, description, or href", () => {
    expect(filterNavItems(KEYBOARD_NAV_ITEMS, "")).toHaveLength(
      KEYBOARD_NAV_ITEMS.length
    );

    const categoryMatches = filterNavItems(KEYBOARD_NAV_ITEMS, "software");
    expect(categoryMatches.some((item) => item.href === "/categories")).toBe(
      true
    );

    const submitMatches = filterNavItems(KEYBOARD_NAV_ITEMS, "submit");
    expect(
      submitMatches.some((item) => item.href === "/dashboard/products/new")
    ).toBe(true);

    expect(filterNavItems(KEYBOARD_NAV_ITEMS, "nonexistent-xyz")).toEqual([]);
  });
});
