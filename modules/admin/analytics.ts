import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { BarDatum } from "@/components/admin/charts";

export interface PlatformAnalyticsReport {
  platform: {
    totalVisitors: number;
    uniqueVisitors: number;
    pageViews: number;
    visitorsByCountry: BarDatum[];
    trafficSources: BarDatum[];
    mostVisitedPages: BarDatum[];
    mostDiscoveredProducts: BarDatum[];
    popularCategories: BarDatum[];
  };
  products: {
    productId: string;
    name: string;
    slug: string;
    category: string;
    detailViews: number;
    outboundClicks: number;
    votes: number;
  }[];
  submissions: {
    total: number;
    pending: number;
    approvedOrPublished: number;
    rejected: number;
    approvalRatePct: number;
    rejectionRatePct: number;
    conversionPct: number;
    avgReviewHours: number | null;
  };
}

export async function getPlatformAnalyticsReport(): Promise<PlatformAnalyticsReport> {
  const empty: PlatformAnalyticsReport = {
    platform: {
      totalVisitors: 0,
      uniqueVisitors: 0,
      pageViews: 0,
      visitorsByCountry: [],
      trafficSources: [],
      mostVisitedPages: [],
      mostDiscoveredProducts: [],
      popularCategories: [],
    },
    products: [],
    submissions: {
      total: 0,
      pending: 0,
      approvedOrPublished: 0,
      rejected: 0,
      approvalRatePct: 0,
      rejectionRatePct: 0,
      conversionPct: 0,
      avgReviewHours: null,
    },
  };

  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return empty;
  }

  const [analyticsRes, eventsRes, productsRes, submissionsRes] =
    await Promise.all([
      adminClient
        .from("analytics_events")
        .select("event_name, distinct_id, path, referrer, properties")
        .order("created_at", { ascending: false })
        .limit(2000),
      adminClient
        .from("product_events")
        .select("product_id, event_type, visitor_key, referrer, metadata")
        .order("created_at", { ascending: false })
        .limit(2000),
      adminClient
        .from("products")
        .select(
          "id, name, slug, publication_status, categories:primary_category_id(name), product_votes(count)"
        )
        .eq("publication_status", "published")
        .limit(300),
      adminClient
        .from("product_submissions")
        .select("status, created_at, reviewed_at")
        .limit(1000),
    ]);

  const analyticsRows = analyticsRes.data ?? [];
  const productEvents = eventsRes.data ?? [];
  const products = productsRes.data ?? [];
  const submissions = submissionsRes.data ?? [];

  const uniqueSet = new Set<string>();
  const countryMap = new Map<string, number>();
  const referrerMap = new Map<string, number>();
  const pageMap = new Map<string, number>();
  let pageViews = 0;

  for (const row of analyticsRows) {
    if (row.distinct_id) uniqueSet.add(row.distinct_id as string);
    if (row.event_name === "$pageview" || row.event_name === "page_view") {
      pageViews += 1;
    }
    if (row.path) {
      pageMap.set(row.path as string, (pageMap.get(row.path as string) ?? 0) + 1);
    }
    if (row.referrer) {
      try {
        const host = new URL(row.referrer as string).hostname.replace(/^www\./, "");
        if (
          host !== "naijadirectory.vercel.app" &&
          host !== "naijadirectory.ng" &&
          host !== "localhost" &&
          host !== "127.0.0.1"
        ) {
          referrerMap.set(host, (referrerMap.get(host) ?? 0) + 1);
        }
      } catch {
        referrerMap.set(
          row.referrer as string,
          (referrerMap.get(row.referrer as string) ?? 0) + 1
        );
      }
    }
    const props = row.properties as Record<string, unknown> | null;
    const country =
      (props?.country as string | undefined) ||
      (props?.$geoip_country_name as string | undefined);
    if (country) {
      countryMap.set(country, (countryMap.get(country) ?? 0) + 1);
    }
  }

  const viewMap = new Map<string, number>();
  const clickMap = new Map<string, number>();

  for (const ev of productEvents) {
    if (ev.visitor_key) uniqueSet.add(ev.visitor_key as string);
    if (ev.event_type === "detail_view") {
      viewMap.set(
        ev.product_id as string,
        (viewMap.get(ev.product_id as string) ?? 0) + 1
      );
    } else if (ev.event_type === "outbound_click") {
      clickMap.set(
        ev.product_id as string,
        (clickMap.get(ev.product_id as string) ?? 0) + 1
      );
    }
    if (ev.referrer) {
      try {
        const host = new URL(ev.referrer as string).hostname.replace(/^www\./, "");
        referrerMap.set(host, (referrerMap.get(host) ?? 0) + 1);
      } catch {
        // ignore invalid referrer
      }
    }
  }

  const catCounts = new Map<string, number>();
  const productRows = products.map((p) => {
    const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
    const catName = (cat as { name?: string } | null)?.name ?? "Uncategorized";
    const votes = (p.product_votes as { count: number }[] | null)?.[0]?.count ?? 0;
    const views = viewMap.get(p.id as string) ?? 0;
    const clicks = clickMap.get(p.id as string) ?? 0;

    catCounts.set(catName, (catCounts.get(catName) ?? 0) + Math.max(1, views));

    return {
      productId: p.id as string,
      name: p.name as string,
      slug: p.slug as string,
      category: catName,
      detailViews: views,
      outboundClicks: clicks,
      votes,
    };
  });

  productRows.sort((a, b) => b.detailViews + b.outboundClicks - (a.detailViews + a.outboundClicks));

  const totalSubs = submissions.length;
  const pendingSubs = submissions.filter(
    (s) => s.status === "pending" || s.status === "under_review"
  ).length;
  const approvedOrPublished = submissions.filter(
    (s) => s.status === "approved" || s.status === "published"
  ).length;
  const publishedOnly = submissions.filter((s) => s.status === "published").length;
  const rejectedSubs = submissions.filter((s) => s.status === "rejected").length;
  const reviewedTotal = approvedOrPublished + rejectedSubs;

  const reviewDurations: number[] = [];
  for (const s of submissions) {
    if (s.reviewed_at && s.created_at) {
      const diffMs =
        new Date(s.reviewed_at as string).getTime() -
        new Date(s.created_at as string).getTime();
      if (diffMs >= 0) reviewDurations.push(diffMs / 3_600_000);
    }
  }
  const avgReviewHours =
    reviewDurations.length > 0
      ? Math.round(
          (reviewDurations.reduce((a, b) => a + b, 0) / reviewDurations.length) * 10
        ) / 10
      : null;

  const toSortedBars = (map: Map<string, number>, limit = 8): BarDatum[] =>
    Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([label, value]) => ({ label, value }));

  return {
    platform: {
      totalVisitors: analyticsRows.length + productEvents.length,
      uniqueVisitors: uniqueSet.size,
      pageViews: pageViews || analyticsRows.length,
      visitorsByCountry: toSortedBars(countryMap),
      trafficSources: toSortedBars(referrerMap),
      mostVisitedPages: toSortedBars(pageMap),
      mostDiscoveredProducts: productRows
        .slice(0, 8)
        .map((p) => ({ label: p.name, value: p.detailViews })),
      popularCategories: toSortedBars(catCounts),
    },
    products: productRows,
    submissions: {
      total: totalSubs,
      pending: pendingSubs,
      approvedOrPublished,
      rejected: rejectedSubs,
      approvalRatePct:
        reviewedTotal > 0 ? Math.round((approvedOrPublished / reviewedTotal) * 100) : 0,
      rejectionRatePct:
        reviewedTotal > 0 ? Math.round((rejectedSubs / reviewedTotal) * 100) : 0,
      conversionPct:
        totalSubs > 0 ? Math.round((publishedOnly / totalSubs) * 100) : 0,
      avgReviewHours,
    },
  };
}

export function buildAnalyticsCsv(report: PlatformAnalyticsReport): string {
  const escape = (val: string | number) => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const lines: string[] = [];
  lines.push("Section,Metric,Value");
  lines.push(`Platform,Total Events,${escape(report.platform.totalVisitors)}`);
  lines.push(`Platform,Unique Visitors,${escape(report.platform.uniqueVisitors)}`);
  lines.push(`Platform,Page Views,${escape(report.platform.pageViews)}`);
  lines.push(`Submissions,Total Submissions,${escape(report.submissions.total)}`);
  lines.push(`Submissions,Pending,${escape(report.submissions.pending)}`);
  lines.push(`Submissions,Approval Rate %,${escape(report.submissions.approvalRatePct)}`);
  lines.push(`Submissions,Rejection Rate %,${escape(report.submissions.rejectionRatePct)}`);
  lines.push(`Submissions,Conversion Rate %,${escape(report.submissions.conversionPct)}`);
  lines.push("");
  lines.push("Product Name,Slug,Category,Detail Views,Outbound Clicks,Votes");
  for (const p of report.products) {
    lines.push(
      [
        escape(p.name),
        escape(p.slug),
        escape(p.category),
        p.detailViews,
        p.outboundClicks,
        p.votes,
      ].join(",")
    );
  }

  return lines.join("\n");
}
