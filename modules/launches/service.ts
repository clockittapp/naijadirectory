import { createSupabaseServerClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import type {
  CommentInput,
  LaunchSubmissionInput,
} from "@/lib/validation/community";
import { isVerifiedProductOwner } from "@/modules/founders/service";
import type { LaunchStatus } from "@/types/domain";

export interface LaunchSummary {
  id: string;
  product_id: string;
  slug: string;
  title: string;
  description: string;
  launch_date: string | null;
  status: LaunchStatus;
  vote_count: number;
  product: {
    name: string;
    slug: string;
    tagline: string;
    website_url: string;
    category_name: string;
  };
  source: "supabase" | "dev_preview";
}

export interface LaunchComment {
  id: string;
  launch_id: string;
  parent_comment_id: string | null;
  body: string;
  created_at: string;
  author: {
    username: string;
    display_name: string;
  };
}

const DEV_PREVIEW_LAUNCHES: LaunchSummary[] = [
  {
    id: "launch-preview-1",
    product_id: "preview-2",
    slug: "lodgehere-campus-launch",
    title: "LodgeHere 2.0 — Campus Housing Discovery",
    description:
      "We rebuilt LodgeHere from the ground up with verified hostel inspections, transparent utility breakdowns, and instant campus proximity filtering.",
    launch_date: "2026-12-19",
    status: "published",
    vote_count: 64,
    product: {
      name: "LodgeHere",
      slug: "lodgehere",
      tagline:
        "Verified student accommodation discovery and booking around Nigerian campuses.",
      website_url: "https://example.com/lodgehere",
      category_name: "PropTech & Housing",
    },
    source: "dev_preview",
  },
  {
    id: "launch-preview-2",
    product_id: "preview-4",
    slug: "bumpa-pos-sync",
    title: "Bumpa Inventory & Terminal Sync",
    description:
      "Real-time stock synchronization across Instagram, WhatsApp, storefront, and in-store terminal checkouts for Nigerian retail SMEs.",
    launch_date: "2026-12-19",
    status: "published",
    vote_count: 51,
    product: {
      name: "Bumpa",
      slug: "bumpa",
      tagline:
        "Commerce operating system for Nigerian SMEs to manage inventory, orders, and WhatsApp sales.",
      website_url: "https://getbumpa.com",
      category_name: "Commerce & Retail",
    },
    source: "dev_preview",
  },
];

export async function getPublicLaunches(): Promise<LaunchSummary[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return DEV_PREVIEW_LAUNCHES;
  }

  const { data, error } = await supabase
    .from("launches")
    .select(
      `
      id, product_id, slug, title, description, launch_date, status,
      products:product_id (
        name, slug, tagline, website_url,
        categories:primary_category_id (name)
      ),
      launch_votes (count)
    `
    )
    .in("status", ["scheduled", "published", "completed"])
    .order("launch_date", { ascending: false })
    .limit(50);

  if (error || !data || data.length === 0) {
    return DEV_PREVIEW_LAUNCHES;
  }

  return (data as unknown as {
    id: string;
    product_id: string;
    slug: string;
    title: string;
    description: string;
    launch_date: string | null;
    status: LaunchStatus;
    products: {
      name: string;
      slug: string;
      tagline: string;
      website_url: string;
      categories: { name: string } | null;
    } | null;
    launch_votes: { count: number }[] | null;
  }[]).map((row) => ({
    id: row.id,
    product_id: row.product_id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    launch_date: row.launch_date,
    status: row.status,
    vote_count: row.launch_votes?.[0]?.count ?? 0,
    product: {
      name: row.products?.name ?? "Product",
      slug: row.products?.slug ?? "product",
      tagline: row.products?.tagline ?? "",
      website_url: row.products?.website_url ?? "https://example.com",
      category_name: row.products?.categories?.name ?? "SaaS",
    },
    source: "supabase" as const,
  }));
}

export async function getLaunchBySlug(slug: string): Promise<{
  launch: LaunchSummary | null;
  comments: LaunchComment[];
}> {
  const launches = await getPublicLaunches();
  const launch = launches.find((l) => l.slug === slug) ?? null;
  if (!launch) {
    return { launch: null, comments: [] };
  }

  if (launch.source === "dev_preview") {
    return { launch, comments: [] };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { launch, comments: [] };
  }

  const { data: comments } = await supabase
    .from("comments")
    .select(
      `
      id, launch_id, parent_comment_id, body, created_at,
      author:profile_id (username, display_name)
    `
    )
    .eq("launch_id", launch.id)
    .eq("status", "active")
    .order("created_at", { ascending: true });

  return {
    launch,
    comments: (comments ?? []) as unknown as LaunchComment[],
  };
}

export async function createLaunchSubmission(
  userId: string,
  input: LaunchSubmissionInput
): Promise<{ ok: boolean; slug?: string; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const isOwner = await isVerifiedProductOwner(userId, input.productId);
  if (!isOwner) {
    return {
      ok: false,
      error: "Only verified product owners can submit a launch.",
    };
  }

  const baseSlug = slugify(input.title) || "launch";
  const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;

  const { error } = await supabase.from("launches").insert({
    product_id: input.productId,
    slug: uniqueSlug,
    title: input.title,
    description: input.description,
    launch_date: input.launchDate || null,
    status: "pending",
    submitted_by: userId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, slug: uniqueSlug };
}

export async function toggleLaunchVote(
  userId: string,
  launchId: string
): Promise<{ ok: boolean; voted?: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const { data: launch } = await supabase
    .from("launches")
    .select("product_id")
    .eq("id", launchId)
    .maybeSingle();

  if (!launch) {
    return { ok: false, error: "Launch not found." };
  }

  const isOwner = await isVerifiedProductOwner(
    userId,
    launch.product_id as string
  );
  if (isOwner) {
    return {
      ok: false,
      error: "Founders cannot vote on their own product launches.",
    };
  }

  const { data: existing } = await supabase
    .from("launch_votes")
    .select("id")
    .eq("launch_id", launchId)
    .eq("profile_id", userId)
    .maybeSingle();

  if (existing) {
    await supabase.from("launch_votes").delete().eq("id", existing.id);
    return { ok: true, voted: false };
  }

  const { error } = await supabase.from("launch_votes").insert({
    launch_id: launchId,
    profile_id: userId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, voted: true };
}

export async function postLaunchComment(
  userId: string,
  input: CommentInput
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const { error } = await supabase.from("comments").insert({
    launch_id: input.launchId,
    profile_id: userId,
    parent_comment_id: input.parentCommentId ?? null,
    body: input.body,
    status: "active",
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function getUserLaunches(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("launches")
    .select("id, slug, title, status, launch_date, created_at, products:product_id(name)")
    .eq("submitted_by", userId)
    .order("created_at", { ascending: false });

  return (data ?? []) as unknown as {
    id: string;
    slug: string;
    title: string;
    status: LaunchStatus;
    launch_date: string | null;
    created_at: string;
    products: { name: string } | null;
  }[];
}
