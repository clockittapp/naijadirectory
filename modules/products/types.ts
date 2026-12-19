import type {
  AvailabilityStatus,
  Category,
  NigerianConnectionType,
  PricingModel,
  ProductSummary,
  VerificationStatus,
} from "@/types/domain";

export type DirectorySortView =
  | "trending"
  | "newest"
  | "most_upvoted"
  | "highest_rated"
  | "recently_updated"
  | "featured"
  | "launching_now";

export interface ExploreFilters {
  q?: string;
  category?: string;
  pricing?: PricingModel;
  platform?: string;
  availability?: AvailabilityStatus;
  sort?: DirectorySortView;
  page?: number;
  pageSize?: number;
}

export interface PaginatedProductsResult {
  items: ProductSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  source: "supabase" | "dev_preview";
}

export interface ProductDetail extends ProductSummary {
  short_description: string;
  full_description: string;
  nigerian_connection_description: string;
  published_at: string | null;
  updated_at: string;
  tags: { id: string; name: string; slug: string }[];
  images: { id: string; storage_path: string; alt_text: string | null }[];
  founders: {
    username: string;
    display_name: string;
    avatar_url: string | null;
    ownership_role: string;
  }[];
  rating_average: number | null;
  rating_count: number;
  active_launch: {
    slug: string;
    title: string;
    launch_date: string | null;
    status: string;
  } | null;
  source: "supabase" | "dev_preview";
}

export interface DirectoryOverview {
  categories: Category[];
  trending: ProductSummary[];
  newest: ProductSummary[];
  launching: ProductSummary[];
  featured: ProductSummary[];
  source: "supabase" | "dev_preview";
}

export const NIGERIAN_CONNECTION_LABELS: Record<NigerianConnectionType, string> = {
  nigerian_founded: "Nigerian-Founded",
  nigerian_built: "Nigerian-Built",
  nigerian_origin: "Nigerian-Origin (Global / Diaspora)",
};

export const PRICING_MODEL_LABELS: Record<PricingModel, string> = {
  free: "Free",
  freemium: "Freemium",
  paid: "Paid",
  open_source: "Open Source",
  contact: "Contact for Pricing",
};

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  live: "Live",
  beta: "Beta",
  waitlist: "Waitlist",
  coming_soon: "Coming Soon",
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  unverified: "Unverified",
  pending: "Verification Pending",
  verified: "Verified Nigerian Product",
  rejected: "Verification Rejected",
};
