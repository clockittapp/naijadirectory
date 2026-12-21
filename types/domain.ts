export type UserRole = "member" | "founder" | "moderator" | "admin" | "super_admin";

export type AccountStatus = "active" | "suspended";

export type ReviewModerationStatus = "active" | "pending" | "rejected" | "hidden" | "removed";

export type AdminPermission =
  | "view_overview"
  | "manage_submissions"
  | "publish_products"
  | "manage_products"
  | "moderate_reviews"
  | "manage_users"
  | "manage_categories"
  | "manage_featured"
  | "manage_launches"
  | "view_analytics"
  | "manage_notifications"
  | "manage_content"
  | "manage_settings"
  | "view_logs"
  | "manage_admins";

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
  account_status?: AccountStatus;
  suspended_reason?: string | null;
  suspended_at?: string | null;
  is_verified?: boolean;
  last_active_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  parent_id?: string | null;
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

