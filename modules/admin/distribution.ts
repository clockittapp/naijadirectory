import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { BarDatum } from "@/components/admin/charts";

export type DistributionRange = "7d" | "30d" | "90d" | "all";

export interface DailyTrendPoint {
  date: string;
  views: number;
  clicks: number;
}

export interface ProductDistributionReport {
  range: DistributionRange;
  totalViews: number;
  uniqueVisitors: number;
  totalClicks: number;
  totalShares: number;
  totalCopyLinks: number;
  mostViewedProducts: BarDatum[];
  mostClickedProducts: BarDatum[];
  topSources: BarDatum[];
  topCampaigns: BarDatum[];
  dailyTrends: DailyTrendPoint[];
  publishedProducts: { id: string; name: string; slug: string }[];
}

const VIEW_TYPES = new Set(["product_view", "detail_view"]);
const CLICK_TYPES = new Set(["website_click", "outbound_click"]);

function getCutoffIso(range: DistributionRange): string | null {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

export async function getProductDistributionAnalytics(
  range: DistributionRange = "30d"
): Promise<ProductDistributionReport> {
  const empty: ProductDistributionReport = {
    range,
    totalViews: 0,
    uniqueVisitors: 0,
    totalClicks: 0,
    totalShares: 0,
    totalCopyLinks: 0,
    mostViewedProducts: [],
    mostClickedProducts: [],
    topSources: [],
    topCampaigns: [],
    dailyTrends: [],
    publishedProducts: [],
  };

  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return empty;
  }

  const cutoff = getCutoffIso(range);

  let eventsQuery = adminClient
    .from("product_events")
    .select(
      "product_id, event_type, visitor_key, source, medium, campaign, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(5000);

  if (cutoff) {
    eventsQuery = eventsQuery.gte("created_at", cutoff);
  }

  const [eventsRes, productsRes] = await Promise.all([
    eventsQuery,
    adminClient
      .from("products")
      .select("id, name, slug")
      .eq("publication_status", "published")
      .order("name", { ascending: true })
      .limit(300),
  ]);

  const publishedProducts = (productsRes.data ?? []) as {
    id: string;
    name: string;
    slug: string;
  }[];
  const productNameById = new Map(
    publishedProducts.map((p) => [p.id, p.name])
  );

  const events = eventsRes.data ?? [];
  const uniqueVisitors = new Set<string>();
  const viewsByProduct = new Map<string, number>();
  const clicksByProduct = new Map<string, number>();
  const sourceCounts = new Map<string, number>();
  const campaignCounts = new Map<string, number>();
  const dailyMap = new Map<string, { views: number; clicks: number }>();

  let totalViews = 0;
  let totalClicks = 0;
  let totalShares = 0;
  let totalCopyLinks = 0;

  for (const row of events) {
    const type = String(row.event_type ?? "");
    const productId = String(row.product_id ?? "");
    const visitorKey = String(row.visitor_key ?? "");
    const source = String(row.source ?? "direct").toLowerCase();
    const medium = String(row.medium ?? "none").toLowerCase();
    const campaign = String(row.campaign ?? "none").toLowerCase();
    const day = String(row.created_at ?? "").slice(0, 10);

    if (visitorKey) {
      uniqueVisitors.add(visitorKey);
    }

    const productLabel = productNameById.get(productId) ?? "Unknown product";

    if (VIEW_TYPES.has(type)) {
      totalViews += 1;
      viewsByProduct.set(
        productLabel,
        (viewsByProduct.get(productLabel) ?? 0) + 1
      );
      if (day) {
        const cur = dailyMap.get(day) ?? { views: 0, clicks: 0 };
        cur.views += 1;
        dailyMap.set(day, cur);
      }
    } else if (CLICK_TYPES.has(type)) {
      totalClicks += 1;
      clicksByProduct.set(
        productLabel,
        (clicksByProduct.get(productLabel) ?? 0) + 1
      );
      if (day) {
        const cur = dailyMap.get(day) ?? { views: 0, clicks: 0 };
        cur.clicks += 1;
        dailyMap.set(day, cur);
      }
    } else if (type === "social_share" || type === "share") {
      totalShares += 1;
    } else if (type === "copy_link") {
      totalCopyLinks += 1;
    }

    if (VIEW_TYPES.has(type) || CLICK_TYPES.has(type)) {
      const sourceLabel =
        source === "direct" ? "Direct" : `${source} / ${medium}`;
      sourceCounts.set(sourceLabel, (sourceCounts.get(sourceLabel) ?? 0) + 1);
      if (campaign && campaign !== "none" && campaign !== "internal") {
        campaignCounts.set(campaign, (campaignCounts.get(campaign) ?? 0) + 1);
      }
    }
  }

  const toSortedBars = (map: Map<string, number>, limit = 8): BarDatum[] =>
    Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([label, value]) => ({ label, value }));

  const dailyTrends: DailyTrendPoint[] = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([date, counts]) => ({
      date,
      views: counts.views,
      clicks: counts.clicks,
    }));

  return {
    range,
    totalViews,
    uniqueVisitors: uniqueVisitors.size,
    totalClicks,
    totalShares,
    totalCopyLinks,
    mostViewedProducts: toSortedBars(viewsByProduct),
    mostClickedProducts: toSortedBars(clicksByProduct),
    topSources: toSortedBars(sourceCounts),
    topCampaigns: toSortedBars(campaignCounts),
    dailyTrends,
    publishedProducts,
  };
}
