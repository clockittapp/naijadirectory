import { createSupabaseServerClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import type {
  CollectionInput,
  FounderResponseInput,
  ReviewInput,
} from "@/lib/validation/community";
import { isVerifiedProductOwner } from "@/modules/founders/service";

export interface PublicCollectionSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  visibility: "public" | "private";
  owner_username: string;
  product_count: number;
  source: "supabase" | "dev_preview";
}

export function canViewCollection(params: {
  visibility: "public" | "private";
  ownerProfileId: string;
  viewerUserId: string | null;
}): boolean {
  if (params.visibility === "public") return true;
  return Boolean(params.viewerUserId && params.viewerUserId === params.ownerProfileId);
}

export async function getUserVotedProductIds(
  userId: string | null | undefined
): Promise<Set<string>> {
  if (!userId) return new Set();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return new Set();

  const { data } = await supabase
    .from("product_votes")
    .select("product_id")
    .eq("profile_id", userId);

  return new Set(
    (data ?? []).map((row) => String((row as { product_id: string }).product_id))
  );
}

export async function getUserOwnedProductIds(
  userId: string | null | undefined
): Promise<Set<string>> {
  if (!userId) return new Set();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return new Set();

  const { data } = await supabase
    .from("product_owners")
    .select("product_id")
    .eq("profile_id", userId)
    .eq("verification_status", "verified");

  return new Set(
    (data ?? []).map((row) => String((row as { product_id: string }).product_id))
  );
}

export interface ProductReviewItem {
  id: string;
  product_id: string;
  profile_id: string;
  rating: number;
  title: string;
  body: string;
  usage_context: string | null;
  founder_response: string | null;
  founder_response_at: string | null;
  created_at: string;
  author_name: string;
  author_username: string;
  author_avatar_url: string | null;
}

export async function getProductReviews(
  productId: string
): Promise<ProductReviewItem[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("reviews")
    .select(
      `
      id, product_id, profile_id, rating, title, body, usage_context,
      founder_response, founder_response_at, created_at,
      author:profile_id (username, display_name, avatar_url)
    `
    )
    .eq("product_id", productId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) {
    return [];
  }

  return (
    data as unknown as {
      id: string;
      product_id: string;
      profile_id: string;
      rating: number;
      title: string;
      body: string;
      usage_context: string | null;
      founder_response: string | null;
      founder_response_at: string | null;
      created_at: string;
      author: {
        username: string;
        display_name: string;
        avatar_url: string | null;
      } | null;
    }[]
  ).map((row) => ({
    id: row.id,
    product_id: row.product_id,
    profile_id: row.profile_id,
    rating: row.rating,
    title: row.title,
    body: row.body,
    usage_context: row.usage_context,
    founder_response: row.founder_response,
    founder_response_at: row.founder_response_at,
    created_at: row.created_at,
    author_name: row.author?.display_name ?? "Community Member",
    author_username: row.author?.username ?? "member",
    author_avatar_url: row.author?.avatar_url ?? null,
  }));
}

export async function toggleProductVote(
  userId: string,
  productId: string
): Promise<{ ok: boolean; voted?: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  // PRD 5.10: Founders must not vote on their own products
  const isOwner = await isVerifiedProductOwner(userId, productId);
  if (isOwner) {
    return { ok: false, error: "Founders cannot vote on their own products." };
  }

  const { data: existing } = await supabase
    .from("product_votes")
    .select("id")
    .eq("product_id", productId)
    .eq("profile_id", userId)
    .maybeSingle();

  if (existing) {
    await supabase.from("product_votes").delete().eq("id", existing.id);
    return { ok: true, voted: false };
  }

  const { error } = await supabase.from("product_votes").insert({
    product_id: productId,
    profile_id: userId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, voted: true };
}

export async function upsertProductReview(
  userId: string,
  input: ReviewInput
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const isOwner = await isVerifiedProductOwner(userId, input.productId);
  if (isOwner) {
    return { ok: false, error: "Founders cannot review their own product." };
  }

  const { error } = await supabase.from("reviews").upsert(
    {
      product_id: input.productId,
      profile_id: userId,
      rating: input.rating,
      title: input.title,
      body: input.body,
      usage_context: input.usageContext ?? null,
      status: "active",
    },
    { onConflict: "product_id,profile_id" }
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function postFounderReviewResponse(
  userId: string,
  input: FounderResponseInput
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const { data: review } = await supabase
    .from("reviews")
    .select("product_id")
    .eq("id", input.reviewId)
    .maybeSingle();

  if (!review) {
    return { ok: false, error: "Review not found." };
  }

  const isOwner = await isVerifiedProductOwner(
    userId,
    review.product_id as string
  );
  if (!isOwner) {
    return {
      ok: false,
      error: "Only verified product owners can post a founder response.",
    };
  }

  const { error } = await supabase
    .from("reviews")
    .update({
      founder_response: input.founderResponse,
      founder_response_at: new Date().toISOString(),
    })
    .eq("id", input.reviewId);

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function toggleBookmark(
  userId: string,
  productId: string
): Promise<{ ok: boolean; bookmarked?: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const { data: existing } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("profile_id", userId)
    .eq("product_id", productId)
    .maybeSingle();

  if (existing) {
    await supabase.from("bookmarks").delete().eq("id", existing.id);
    return { ok: true, bookmarked: false };
  }

  const { error } = await supabase.from("bookmarks").insert({
    profile_id: userId,
    product_id: productId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, bookmarked: true };
}

export async function toggleFollowFounder(
  followerId: string,
  followedId: string
): Promise<{ ok: boolean; following?: boolean; error?: string }> {
  if (followerId === followedId) {
    return { ok: false, error: "You cannot follow yourself." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const { data: existing } = await supabase
    .from("follows")
    .select("id")
    .eq("follower_profile_id", followerId)
    .eq("followed_profile_id", followedId)
    .maybeSingle();

  if (existing) {
    await supabase.from("follows").delete().eq("id", existing.id);
    return { ok: true, following: false };
  }

  const { error } = await supabase.from("follows").insert({
    follower_profile_id: followerId,
    followed_profile_id: followedId,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, following: true };
}

export async function createCollection(
  userId: string,
  input: CollectionInput
): Promise<{ ok: boolean; slug?: string; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  const slug = `${slugify(input.name) || "collection"}-${Date.now().toString(36)}`;

  const { error } = await supabase.from("collections").insert({
    profile_id: userId,
    name: input.name,
    slug,
    description: input.description ?? null,
    visibility: input.visibility,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, slug };
}

export async function getPublicCollections(): Promise<PublicCollectionSummary[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from("collections")
    .select(
      `
      id, name, slug, description, visibility,
      owner:profile_id (username),
      collection_products (count)
    `
    )
    .eq("visibility", "public")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data || data.length === 0) {
    return [];
  }

  return (data as unknown as {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    visibility: "public" | "private";
    owner: { username: string } | null;
    collection_products: { count: number }[] | null;
  }[]).map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    visibility: row.visibility,
    owner_username: row.owner?.username ?? "member",
    product_count: row.collection_products?.[0]?.count ?? 0,
    source: "supabase" as const,
  }));
}
