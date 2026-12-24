import { describe, expect, it } from "vitest";
import { aggregateFounderProductEvents } from "@/modules/founders/analytics";

describe("founder distribution analytics aggregation", () => {
  const owned = [
    { id: "p-1", name: "LodgeHere", slug: "lodgehere" },
    { id: "p-2", name: "Clockitt", slug: "clockitt" },
  ];

  it("aggregates legacy and new event types strictly for owned products", () => {
    const result = aggregateFounderProductEvents(
      owned,
      [
        {
          product_id: "p-1",
          event_type: "product_view",
          visitor_key: "v-1",
          source: "x",
          medium: "social",
          campaign: "launch_week",
          device_type: "mobile",
          created_at: "2026-12-23T10:00:00Z",
        },
        {
          product_id: "p-1",
          event_type: "detail_view",
          visitor_key: "v-1",
          source: "direct",
          medium: "none",
          campaign: "none",
          device_type: "mobile",
          created_at: "2026-12-23T11:00:00Z",
        },
        {
          product_id: "p-1",
          event_type: "website_click",
          visitor_key: "v-1",
          source: "x",
          medium: "social",
          campaign: "launch_week",
          device_type: "mobile",
          created_at: "2026-12-23T11:05:00Z",
        },
        {
          product_id: "p-1",
          event_type: "copy_link",
          visitor_key: "v-1",
        },
        {
          product_id: "p-1",
          event_type: "social_share",
          visitor_key: "v-1",
        },
        {
          product_id: "p-2",
          event_type: "outbound_click",
          visitor_key: "v-2",
          source: "naijalaunches",
          medium: "email",
          campaign: "weekly_newsletter",
          device_type: "desktop",
          created_at: "2026-12-24T09:00:00Z",
        },
        {
          // Unowned product — must be ignored
          product_id: "p-other",
          event_type: "product_view",
          visitor_key: "v-99",
          source: "google",
          medium: "organic",
        },
      ],
      "30d"
    );

    expect(result.totals).toEqual({
      views: 2,
      uniqueVisitors: 2,
      websiteClicks: 2,
      clickThroughRatePct: 100,
      shares: 1,
      copyLinks: 1,
      votes: 0,
    });

    expect(result.products[0]).toMatchObject({
      productSlug: "lodgehere",
      views: 2,
      uniqueVisitors: 1,
      websiteClicks: 1,
      clickThroughRatePct: 50,
      shares: 1,
      copyLinks: 1,
    });

    expect(result.topSources).toContainEqual({ label: "x / social", value: 2 });
    expect(result.topCampaigns).toContainEqual({
      label: "launch_week",
      value: 2,
    });
    expect(result.devices).toContainEqual({ label: "Mobile", value: 3 });
    expect(result.dailyTrends).toHaveLength(2);
  });

  it("returns zero CTR safely when there are no views", () => {
    const result = aggregateFounderProductEvents(owned, [], "7d");
    expect(result.totals.views).toBe(0);
    expect(result.totals.clickThroughRatePct).toBe(0);
    expect(result.products).toHaveLength(2);
  });
});
