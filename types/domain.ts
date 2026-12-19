export type UserRole = "member" | "founder" | "moderator" | "admin";

export type PricingModel = "free" | "freemium" | "paid" | "open_source" | "contact";

export type AvailabilityStatus = "live" | "beta" | "waitlist" | "coming_soon";

export type NigerianConnectionType =
  | "nigerian_founded"
  | "nigerian_built"
  | "nigerian_origin";

export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export type PublicationStatus =
  | "draft"
  | "approved"
  | "published"
  | "suspended"
  | "archived";

export type SubmissionStatus =
  | "draft"
  | "pending"
  | "under_review"
  | "changes_requested"
  | "approved"
  | "published"
  | "rejected"
  | "suspended"
  | "archived";

export type LaunchStatus =
  | "draft"
  | "scheduled"
  | "pending"
  | "published"
  | "completed"
  | "cancelled";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  website_url: string | null;
  social_links: Record<string, string>;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  website_url: string;
  logo_url: string | null;
  category_name: string;
  category_slug: string;
  pricing_model: PricingModel;
  platforms: string[];
  availability_status: AvailabilityStatus;
  nigerian_connection_type: NigerianConnectionType;
  verification_status: VerificationStatus;
  publication_status: PublicationStatus;
  is_featured: boolean;
  vote_count: number;
  is_launching_now?: boolean;
  founder_name?: string;
  location?: string;
}

