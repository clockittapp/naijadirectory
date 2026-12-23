import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { BarDatum, TimeSeriesPoint } from "@/components/admin/charts";

export interface StatWithGrowth {
  label: string;
  value: number;
  growthPct: number | null;
  href?: string;
}

export interface OverviewDashboardData {
  stats: {
    totalSubmitted: StatWithGrowth;
    totalPublished: StatWithGrowth;
    pendingSubmissions: StatWithGrowth;
    underReview: StatWithGrowth;
    rejectedSubmissions: StatWithGrowth;
    awaitingUpdates: StatWithGrowth;
    registeredFounders: StatWithGrowth;
    registeredUsers: StatWithGrowth;
    publicReviews: StatWithGrowth;
    newsletterSubscribers: StatWithGrowth;
  };
  charts: {
    submissionsOverTime: TimeSeriesPoint[];
    publishedOverTime: TimeSeriesPoint[];
    categoryDistribution: BarDatum[];
    mostViewedProducts: BarDatum[];
    mostClickedProducts: BarDatum[];
    topReferrers: BarDatum[];
    visitorsByCountry: BarDatum[];
    approvalRate: {
      rate: number;
      approvedCount: number;
      totalReviewed: number;
    };
  };
  recent: {
    latestSubmissions: {
      id: string;
      name: string;
      status: string;
      submissionType: string;
      createdAt: string;
      submitterName: string;
    }[];
    recentlyApproved: {
      id: string;
      name: string;
      slug: string;
      updatedAt: string;
    }[];
    recentlyPublished: {
      id: string;
      name: string;
      slug: string;
      publishedAt: string | null;
    }[];
    latestUsers: {
      id: string;
      displayName: string;
      username: string;
      role: string;
      createdAt: string;
    }[];
    recentReviews: {
      id: string;
      productName: string;
      reviewerName: string;
      rating: number;
      status: string;
      createdAt: string;
    }[];
    recentAdminActions: {
      id: string;
      action: string;
      targetType: string;
      actorName: string;
      createdAt: string;
    }[];
  };
}

function computeGrowthPct(currentPeriod: number, previousPeriod: number): number | null {
  if (previousPeriod === 0 && currentPeriod === 0) return null;
  if (previousPeriod === 0) return 100;
  return Math.round(((currentPeriod - previousPeriod) / previousPeriod) * 100);
}

function buildDailySeries(
  dates: string[],
  days = 14
): TimeSeriesPoint[] {
  const now = new Date();
  const buckets = new Map<string, number>();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(now.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, 0);
  }

  for (const iso of dates) {
    const key = iso.slice(0, 10);
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
  }

  return Array.from(buckets.entries()).map(([key, value]) => ({
    label: key.slice(5),
    value,
  }));
}

export async function getOverviewDashboardData(): Promise<OverviewDashboardData> {
  const emptyStat = (label: string, href?: string): StatWithGrowth => ({
    label,
    value: 0,
    growthPct: null,
    href,
  });

  const empty: OverviewDashboardData = {
    stats: {
      totalSubmitted: emptyStat("Total Products Submitted", "/admin/submissions"),
      totalPublished: emptyStat("Total Published Products", "/admin/products"),
      pendingSubmissions: emptyStat("Pending Submissions", "/admin/submissions?status=pending"),
      underReview: emptyStat("Products Under Review", "/admin/submissions?status=under_review"),
      rejectedSubmissions: emptyStat("Rejected Submissions", "/admin/submissions?status=rejected"),
      awaitingUpdates: emptyStat("Awaiting Founder Updates", "/admin/submissions?status=changes_requested"),
      registeredFounders: emptyStat("Registered Founders", "/admin/users?role=founder"),
      registeredUsers: emptyStat("Registered Users", "/admin/users"),
      publicReviews: emptyStat("Public Product Reviews", "/admin/reviews"),
      newsletterSubscribers: emptyStat("Newsletter Subscribers", "/admin/notifications"),
    },
    charts: {
      submissionsOverTime: [],
      publishedOverTime: [],
      categoryDistribution: [],
      mostViewedProducts: [],
      mostClickedProducts: [],
      topReferrers: [],
      visitorsByCountry: [],
      approvalRate: { rate: 0, approvedCount: 0, totalReviewed: 0 },
    },
    recent: {
      latestSubmissions: [],
      recentlyApproved: [],
      recentlyPublished: [],
      latestUsers: [],
      recentReviews: [],
      recentAdminActions: [],
    },
  };

  let adminClient;
  try {
    adminClient = createSupabaseAdminClient();
  } catch {
    return empty;
  }

  const now = new Date();
  const d30 = new Date(now.getTime() - 30 * 86400_000).toISOString();
  const d60 = new Date(now.getTime() - 60 * 86400_000).toISOString();

  async function fetchOverviewRows(client: ReturnType<typeof createSupabaseAdminClient>) {
    return Promise.all([
      client
        .from("product_submissions")
        .select("id, status, submission_type, submitted_payload, created_at, updated_at, submitter:submitted_by(display_name, username)")
        .order("created_at", { ascending: false })
        .limit(500),
      client
        .from("products")
        .select("id, name, slug, publication_status, published_at, created_at, updated_at, categories:primary_category_id(name)")
        .order("created_at", { ascending: false })
        .limit(500),
      client
        .from("profiles")
        .select("id, display_name, username, role, created_at")
        .order("created_at", { ascending: false })
        .limit(500),
      client
        .from("reviews")
        .select("id, rating, status, created_at, product:product_id(name), author:profile_id(display_name, username)")
        .order("created_at", { ascending: false })
        .limit(300),
      client
        .from("newsletter_subscribers")
        .select("id, status, created_at")
        .eq("status", "active"),
      client
        .from("product_events")
        .select("product_id, event_type, referrer, metadata, created_at, product:product_id(name)")
        .order("created_at", { ascending: false })
        .limit(1000),
      client
        .from("analytics_events")
        .select("referrer, properties, created_at")
        .order("created_at", { ascending: false })
        .limit(1000),
      client
        .from("audit_logs")
        .select("id, action, target_type, created_at, actor:actor_profile_id(display_name, username)")
        .order("created_at", { ascending: false })
        .limit(12),
    ]);
  }

  let results: Awaited<ReturnType<typeof fetchOverviewRows>>;
  try {
    results = await fetchOverviewRows(adminClient);
  } catch {
    return empty;
  }

  const [
    submissionsRes,
    productsRes,
    profilesRes,
    reviewsRes,
    newsletterRes,
    eventsRes,
    analyticsRes,
    auditRes,
  ] = results;

  const submissions = submissionsRes.data ?? [];
  const products = productsRes.data ?? [];
  const profiles = profilesRes.data ?? [];
  const reviews = reviewsRes.data ?? [];
  const subscribers = newsletterRes.data ?? [];
  const events = eventsRes.data ?? [];
  const analytics = analyticsRes.data ?? [];
  const audits = auditRes.data ?? [];

  const inLast30 = (iso: string | null | undefined) => Boolean(iso && iso >= d30);
  const inPrev30 = (iso: string | null | undefined) =>
    Boolean(iso && iso >= d60 && iso < d30);

  const publishedProducts = products.filter((p) => p.publication_status === "published");
  const pendingSubs = submissions.filter((s) => s.status === "pending");
  const underReviewSubs = submissions.filter((s) => s.status === "under_review");
  const rejectedSubs = submissions.filter((s) => s.status === "rejected");
  const changesReqSubs = submissions.filter((s) => s.status === "changes_requested");
  const founders = profiles.filter((p) => p.role === "founder");
  const activeReviews = reviews.filter((r) => r.status === "active");

  empty.stats = {
    totalSubmitted: {
      label: "Total Products Submitted",
      value: submissions.length,
      growthPct: computeGrowthPct(
        submissions.filter((s) => inLast30(s.created_at)).length,
        submissions.filter((s) => inPrev30(s.created_at)).length
      ),
      href: "/admin/submissions",
    },
    totalPublished: {
      label: "Total Published Products",
      value: publishedProducts.length,
      growthPct: computeGrowthPct(
        publishedProducts.filter((p) => inLast30(p.published_at ?? p.created_at)).length,
        publishedProducts.filter((p) => inPrev30(p.published_at ?? p.created_at)).length
      ),
      href: "/admin/products",
    },
    pendingSubmissions: {
      label: "Pending Submissions",
      value: pendingSubs.length,
      growthPct: null,
      href: "/admin/submissions?status=pending",
    },
    underReview: {
      label: "Products Under Review",
      value: underReviewSubs.length,
      growthPct: null,
      href: "/admin/submissions?status=under_review",
    },
    rejectedSubmissions: {
      label: "Rejected Submissions",
      value: rejectedSubs.length,
      growthPct: null,
      href: "/admin/submissions?status=rejected",
    },
    awaitingUpdates: {
      label: "Awaiting Founder Updates",
      value: changesReqSubs.length,
      growthPct: null,
      href: "/admin/submissions?status=changes_requested",
    },
    registeredFounders: {
      label: "Registered Founders",
      value: founders.length,
      growthPct: computeGrowthPct(
        founders.filter((f) => inLast30(f.created_at)).length,
        founders.filter((f) => inPrev30(f.created_at)).length
      ),
      href: "/admin/users?role=founder",
    },
    registeredUsers: {
      label: "Registered Users",
      value: profiles.length,
      growthPct: computeGrowthPct(
        profiles.filter((u) => inLast30(u.created_at)).length,
        profiles.filter((u) => inPrev30(u.created_at)).length
      ),
      href: "/admin/users",
    },
    publicReviews: {
      label: "Public Product Reviews",
      value: activeReviews.length,
      growthPct: computeGrowthPct(
        activeReviews.filter((r) => inLast30(r.created_at)).length,
        activeReviews.filter((r) => inPrev30(r.created_at)).length
      ),
      href: "/admin/reviews",
    },
    newsletterSubscribers: {
      label: "Newsletter Subscribers",
      value: subscribers.length,
      growthPct: computeGrowthPct(
        subscribers.filter((n) => inLast30(n.created_at)).length,
        subscribers.filter((n) => inPrev30(n.created_at)).length
      ),
      href: "/admin/notifications",
    },
  };

  // Time series
  empty.charts.submissionsOverTime = buildDailySeries(
    submissions.map((s) => s.created_at),
    14
  );
  empty.charts.publishedOverTime = buildDailySeries(
    publishedProducts.map((p) => p.published_at ?? p.created_at),
    14
  );

  // Category distribution
  const catCounts = new Map<string, number>();
  for (const p of publishedProducts) {
    const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
    const catName = (cat as { name?: string } | null)?.name ?? "Uncategorized";
    catCounts.set(catName, (catCounts.get(catName) ?? 0) + 1);
  }
  empty.charts.categoryDistribution = Array.from(catCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, value]) => ({ label, value }));

  // Most viewed & most clicked products
  const viewCounts = new Map<string, { name: string; count: number }>();
  const clickCounts = new Map<string, { name: string; count: number }>();
  const referrerCounts = new Map<string, number>();
  const countryCounts = new Map<string, number>();

  for (const ev of events) {
    const prod = Array.isArray(ev.product) ? ev.product[0] : ev.product;
    const name = (prod as { name?: string } | null)?.name ?? "Product";
    if (ev.event_type === "detail_view") {
      const curr = viewCounts.get(ev.product_id) ?? { name, count: 0 };
      curr.count += 1;
      viewCounts.set(ev.product_id, curr);
    } else if (ev.event_type === "outbound_click") {
      const curr = clickCounts.get(ev.product_id) ?? { name, count: 0 };
      curr.count += 1;
      clickCounts.set(ev.product_id, curr);
    }

    if (ev.referrer) {
      try {
        const host = new URL(ev.referrer).hostname.replace(/^www\./, "");
        referrerCounts.set(host, (referrerCounts.get(host) ?? 0) + 1);
      } catch {
        referrerCounts.set(ev.referrer, (referrerCounts.get(ev.referrer) ?? 0) + 1);
      }
    }
    const meta = ev.metadata as Record<string, unknown> | null;
    if (meta && typeof meta.country === "string" && meta.country) {
      countryCounts.set(meta.country, (countryCounts.get(meta.country) ?? 0) + 1);
    }
  }

  for (const row of analytics) {
    if (row.referrer) {
      try {
        const host = new URL(row.referrer).hostname.replace(/^www\./, "");
        referrerCounts.set(host, (referrerCounts.get(host) ?? 0) + 1);
      } catch {
        referrerCounts.set(row.referrer, (referrerCounts.get(row.referrer) ?? 0) + 1);
      }
    }
    const props = row.properties as Record<string, unknown> | null;
    const country =
      (props?.country as string | undefined) ||
      (props?.$geoip_country_name as string | undefined);
    if (country) {
      countryCounts.set(country, (countryCounts.get(country) ?? 0) + 1);
    }
  }

  empty.charts.mostViewedProducts = Array.from(viewCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((x) => ({ label: x.name, value: x.count }));

  empty.charts.mostClickedProducts = Array.from(clickCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map((x) => ({ label: x.name, value: x.count }));

  empty.charts.topReferrers = Array.from(referrerCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, value]) => ({ label, value }));

  empty.charts.visitorsByCountry = Array.from(countryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, value]) => ({ label, value }));

  // Approval rate
  const approvedCount = submissions.filter(
    (s) => s.status === "approved" || s.status === "published"
  ).length;
  const totalReviewed =
    approvedCount +
    rejectedSubs.length +
    changesReqSubs.length;
  empty.charts.approvalRate = {
    rate: totalReviewed > 0 ? Math.round((approvedCount / totalReviewed) * 100) : 0,
    approvedCount,
    totalReviewed,
  };

  // Recent feeds
  empty.recent.latestSubmissions = submissions.slice(0, 6).map((s) => {
    const payload = s.submitted_payload as Record<string, unknown>;
    const sub = Array.isArray(s.submitter) ? s.submitter[0] : s.submitter;
    return {
      id: s.id,
      name: String(payload?.name ?? "Untitled"),
      status: s.status,
      submissionType: s.submission_type,
      createdAt: s.created_at,
      submitterName:
        (sub as { display_name?: string; username?: string } | null)?.display_name ??
        (sub as { username?: string } | null)?.username ??
        "User",
    };
  });

  empty.recent.recentlyApproved = products
    .filter((p) => p.publication_status === "approved")
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      updatedAt: p.updated_at,
    }));

  empty.recent.recentlyPublished = publishedProducts.slice(0, 5).map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    publishedAt: p.published_at,
  }));

  empty.recent.latestUsers = profiles.slice(0, 6).map((u) => ({
    id: u.id,
    displayName: u.display_name,
    username: u.username,
    role: u.role,
    createdAt: u.created_at,
  }));

  empty.recent.recentReviews = reviews.slice(0, 6).map((r) => {
    const prod = Array.isArray(r.product) ? r.product[0] : r.product;
    const auth = Array.isArray(r.author) ? r.author[0] : r.author;
    return {
      id: r.id,
      productName: (prod as { name?: string } | null)?.name ?? "Product",
      reviewerName:
        (auth as { display_name?: string } | null)?.display_name ?? "User",
      rating: r.rating,
      status: r.status,
      createdAt: r.created_at,
    };
  });

  empty.recent.recentAdminActions = audits.slice(0, 8).map((a) => {
    const actor = Array.isArray(a.actor) ? a.actor[0] : a.actor;
    return {
      id: a.id,
      action: a.action,
      targetType: a.target_type,
      actorName:
        (actor as { display_name?: string } | null)?.display_name ?? "System",
      createdAt: a.created_at,
    };
  });

  return empty;
}
