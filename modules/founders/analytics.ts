import type { BarDatum } from "@/components/admin/charts";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getOwnedProductsForFounder } from "@/modules/founders/service";

export type FounderAnalyticsRange = "7d" | "30d" | "90d" | "all";

export interface FounderDailyTrend {
  date: string;
  views: number;
  clicks: number;
}

export interface FounderProductMetrics {
  productId: string;
  productName: string;
  productSlug: string;
  views: number;
  uniqueVisitors: number;
  websiteClicks: number;
  clickThroughRatePct: number;
  shares: number;
  copyLinks: number;
  votes: number;
}

export interface FounderDistributionAnalytics {
  range: FounderAnalyticsRange;
  totals: {
    views: number;
    uniqueVisitors: number;
    websiteClicks: number;
    clickThroughRatePct: number;
    shares: number;
    copyLinks: number;
    votes: number;
  };
  products: FounderProductMetrics[];
  topSources: BarDatum[];
  topCampaigns: BarDatum[];
  devices: BarDatum[];
  dailyTrends: FounderDailyTrend[];
}

export interface RawFounderEventRow {
  product_id: string;
  event_type: string;
  visitor_key?: string | null;
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  device_type?: string | null;
  created_at?: string | null;
}

const VIEW_TYPES = new Set(["product_view", "detail_view"]);
const CLICK_TYPES = new Set(["website_click", "outbound_click"]);

function getCutoffIso(range: FounderAnalyticsRange): string | null {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function calcCtr(clicks: number, views: number): number {
  if (views <= 0) return 0;
  return Math.round((clicks / views) * 1000) / 10;
}

function toSortedBars(map: Map<string, number>, limit = 6): BarDatum[] {
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, value]) => ({ label, value }));
}

/**
 * Pure aggregation helper for founder product events (shared by server loader and unit tests).
 */
export function aggregateFounderProductEvents(
  ownedProducts: { id: string; name: string; slug: string }[],
  events: RawFounderEventRow[],
  range: FounderAnalyticsRange
): FounderDistributionAnalytics {
  const allVisitors = new Set<string>();
  const sourceCounts = new Map<string, number>();
  const campaignCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  const dailyMap = new Map<string, { views: number; clicks: number }>();

  const perProduct = new Map<
    string,
    {
      views: number;
      visitors: Set<string>;
      clicks: number;
      shares: number;
      copyLinks: number;
      votes: number;
    }
  >();

  for (const product of ownedProducts) {
    perProduct.set(product.id, {
      views: 0,
      visitors: new Set<string>(),
      clicks: 0,
      shares: 0,
      copyLinks: 0,
      votes: 0,
    });
  }

  let totalViews = 0;
  let totalClicks = 0;
  let totalShares = 0;
  let totalCopyLinks = 0;
  let totalVotes = 0;

  for (const row of events) {
    const bucket = perProduct.get(row.product_id);
    if (!bucket) continue;

    const type = String(row.event_type ?? "");
    const visitor = String(row.visitor_key ?? "").trim();
    const source = String(row.source ?? "direct").toLowerCase();
    const medium = String(row.medium ?? "none").toLowerCase();
    const campaign = String(row.campaign ?? "none").toLowerCase();
    const device = String(row.device_type ?? "").toLowerCase();
    const day = String(row.created_at ?? "").slice(0, 10);

    if (visitor && (VIEW_TYPES.has(type) || CLICK_TYPES.has(type))) {
      allVisitors.add(visitor);
      bucket.visitors.add(visitor);
    }

    if (VIEW_TYPES.has(type)) {
      totalViews += 1;
      bucket.views += 1;
      if (day) {
        const cur = dailyMap.get(day) ?? { views: 0, clicks: 0 };
        cur.views += 1;
        dailyMap.set(day, cur);
      }
    } else if (CLICK_TYPES.has(type)) {
      totalClicks += 1;
      bucket.clicks += 1;
      if (day) {
        const cur = dailyMap.get(day) ?? { views: 0, clicks: 0 };
        cur.clicks += 1;
        dailyMap.set(day, cur);
      }
    } else if (type === "social_share" || type === "share") {
      totalShares += 1;
      bucket.shares += 1;
    } else if (type === "copy_link") {
      totalCopyLinks += 1;
      bucket.copyLinks += 1;
    } else if (type === "vote") {
      totalVotes += 1;
      bucket.votes += 1;
    }

    if (VIEW_TYPES.has(type) || CLICK_TYPES.has(type)) {
      const sourceLabel =
        source === "direct" ? "Direct" : `${source} / ${medium}`;
      sourceCounts.set(sourceLabel, (sourceCounts.get(sourceLabel) ?? 0) + 1);

      if (campaign && campaign !== "none" && campaign !== "internal") {
        campaignCounts.set(campaign, (campaignCounts.get(campaign) ?? 0) + 1);
      }

      if (device && device !== "unknown") {
        const label = device.charAt(0).toUpperCase() + device.slice(1);
        deviceCounts.set(label, (deviceCounts.get(label) ?? 0) + 1);
      }
    }
  }

  const products: FounderProductMetrics[] = ownedProducts.map((p) => {
    const b = perProduct.get(p.id)!;
    return {
      productId: p.id,
      productName: p.name,
      productSlug: p.slug,
      views: b.views,
      uniqueVisitors: b.visitors.size,
      websiteClicks: b.clicks,
      clickThroughRatePct: calcCtr(b.clicks, b.views),
      shares: b.shares,
      copyLinks: b.copyLinks,
      votes: b.votes,
    };
  });

  const dailyTrends: FounderDailyTrend[] = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([date, counts]) => ({
      date,
      views: counts.views,
      clicks: counts.clicks,
    }));

  return {
    range,
    totals: {
      views: totalViews,
      uniqueVisitors: allVisitors.size,
      websiteClicks: totalClicks,
      clickThroughRatePct: calcCtr(totalClicks, totalViews),
      shares: totalShares,
      copyLinks: totalCopyLinks,
      votes: totalVotes,
    },
    products,
    topSources: toSortedBars(sourceCounts),
    topCampaigns: toSortedBars(campaignCounts),
    devices: toSortedBars(deviceCounts),
    dailyTrends,
  };
}

export async function getFounderDistributionAnalytics(
  userId: string,
  range: FounderAnalyticsRange = "30d"
): Promise<FounderDistributionAnalytics> {
  const owned = await getOwnedProductsForFounder(userId);
  if (owned.length === 0) {
    return aggregateFounderProductEvents([], [], range);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return aggregateFounderProductEvents(owned, [], range);
  }

  const productIds = owned.map((p) => p.id);
  const cutoff = getCutoffIso(range);

  let query = supabase
    .from("product_events")
    .select(
      "product_id, event_type, visitor_key, source, medium, campaign, device_type, created_at"
    )
    .in("product_id", productIds)
    .order("created_at", { ascending: false })
    .limit(5000);

  if (cutoff) {
    query = query.gte("created_at", cutoff);
  }

  const { data: events } = await query;

  return aggregateFounderProductEvents(
    owned,
    (events ?? []) as RawFounderEventRow[],
    range
  );
}
