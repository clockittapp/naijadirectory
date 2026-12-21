import { describe, expect, it } from "vitest";
import {
  canAccessAdmin,
  hasAdminPermission,
  isFullAdmin,
  isSuperAdmin,
} from "@/lib/permissions/roles";
import { buildAnalyticsCsv } from "@/modules/admin/analytics";

describe("Admin Dashboard RBAC & Analytics", () => {
  it("enforces super_admin, admin, and moderator permission boundaries", () => {
    expect(canAccessAdmin("super_admin")).toBe(true);
    expect(isFullAdmin("super_admin")).toBe(true);
    expect(isSuperAdmin("super_admin")).toBe(true);
    expect(isSuperAdmin("admin")).toBe(false);

    expect(hasAdminPermission("moderator", "manage_submissions")).toBe(true);
    expect(hasAdminPermission("moderator", "publish_products")).toBe(false);
    expect(hasAdminPermission("moderator", "manage_admins")).toBe(false);

    expect(hasAdminPermission("admin", "publish_products")).toBe(true);
    expect(hasAdminPermission("admin", "manage_admins")).toBe(false);

    expect(hasAdminPermission("super_admin", "manage_admins")).toBe(true);
    expect(hasAdminPermission("member", "view_overview")).toBe(false);
  });

  it("applies super-admin permission overrides for admin and moderator", () => {
    expect(
      hasAdminPermission("moderator", "publish_products", {
        publish_products: true,
      })
    ).toBe(true);

    // super_admin always retains full permissions
    expect(
      hasAdminPermission("super_admin", "manage_admins", {
        manage_admins: false,
      })
    ).toBe(true);
  });

  it("builds valid CSV export from analytics report", () => {
    const csv = buildAnalyticsCsv({
      platform: {
        totalVisitors: 120,
        uniqueVisitors: 45,
        pageViews: 90,
        visitorsByCountry: [],
        trafficSources: [],
        mostVisitedPages: [],
        mostDiscoveredProducts: [],
        popularCategories: [],
      },
      products: [
        {
          productId: "p-1",
          name: 'PayStack "NG"',
          slug: "paystack-ng",
          category: "Fintech",
          detailViews: 55,
          outboundClicks: 18,
          votes: 12,
        },
      ],
      submissions: {
        total: 10,
        pending: 2,
        approvedOrPublished: 7,
        rejected: 1,
        approvalRatePct: 88,
        rejectionRatePct: 12,
        conversionPct: 70,
        avgReviewHours: 4.5,
      },
    });

    expect(csv).toContain("Section,Metric,Value");
    expect(csv).toContain('Platform,Total Events,"120"');
    expect(csv).toContain('"PayStack ""NG""","paystack-ng","Fintech",55,18,12');
  });
});
