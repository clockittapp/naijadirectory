-- 0007_admin_dashboard.sql
-- Production Admin Dashboard schema extensions, RBAC, CMS, Settings, Featured Placements, and Email Templates

-- 1. Extend enums safely
alter type public.user_role add value if not exists 'super_admin';
alter type public.moderation_content_status add value if not exists 'pending';
alter type public.moderation_content_status add value if not exists 'rejected';

-- 2. Extend profiles for user management & suspension
alter table public.profiles
  add column if not exists account_status text not null default 'active' check (account_status in ('active', 'suspended')),
  add column if not exists suspended_reason text,
  add column if not exists suspended_at timestamptz,
  add column if not exists is_verified boolean not null default false,
  add column if not exists last_active_at timestamptz;

-- 3. Extend categories for subcategories
alter table public.categories
  add column if not exists parent_id uuid references public.categories(id) on delete set null;

create index if not exists idx_categories_parent on public.categories(parent_id);

-- 4. Extend products for rich editing & SEO metadata
alter table public.products
  add column if not exists problem_solved text,
  add column if not exists target_audience text,
  add column if not exists key_features text[] not null default array[]::text[],
  add column if not exists demo_video_url text,
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists suspension_reason text;

-- 5. Extend reviews for moderation flags & audit metadata
alter table public.reviews
  add column if not exists is_flagged boolean not null default false,
  add column if not exists moderation_note text,
  add column if not exists moderated_by uuid references public.profiles(id) on delete set null,
  add column if not exists moderated_at timestamptz;

-- 6. Extend launches for admin featuring & notes
alter table public.launches
  add column if not exists is_featured boolean not null default false,
  add column if not exists banner_image_url text,
  add column if not exists admin_notes text;

-- 7. Update SQL security helper functions to include super_admin
-- Cast role::text so this migration can run in a single transaction alongside ALTER TYPE ... ADD VALUE
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role::text = 'super_admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role::text in ('admin', 'super_admin') from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_moderator_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role::text in ('moderator', 'admin', 'super_admin') from public.profiles where id = auth.uid()), false);
$$;

-- 8. Featured placements & spotlights
create table if not exists public.featured_placements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  placement_type text not null check (placement_type in ('homepage_featured', 'product_of_the_day', 'weekly_spotlight')),
  title text,
  note text,
  sort_order integer not null default 0,
  starts_at timestamptz not null default timezone('utc', now()),
  ends_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_featured_placements_type_active
  on public.featured_placements(placement_type, is_active, sort_order);

drop trigger if exists trg_featured_placements_updated_at on public.featured_placements;
create trigger trg_featured_placements_updated_at
  before update on public.featured_placements
  for each row execute function public.set_updated_at();

alter table public.featured_placements enable row level security;

drop policy if exists "featured_placements_select_public" on public.featured_placements;
create policy "featured_placements_select_public" on public.featured_placements
  for select using (is_active = true or public.is_moderator_or_admin());

drop policy if exists "featured_placements_admin_manage" on public.featured_placements;
create policy "featured_placements_admin_manage" on public.featured_placements
  for all using (public.is_admin());

-- 9. Newsletter subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  status text not null default 'active' check (status in ('active', 'unsubscribed')),
  source text default 'website',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.newsletter_subscribers enable row level security;

drop policy if exists "newsletter_subscribers_insert_public" on public.newsletter_subscribers;
create policy "newsletter_subscribers_insert_public" on public.newsletter_subscribers
  for insert with check (true);

drop policy if exists "newsletter_subscribers_admin_select" on public.newsletter_subscribers;
create policy "newsletter_subscribers_admin_select" on public.newsletter_subscribers
  for select using (public.is_admin());

-- 10. Reusable email templates
create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  template_key text unique not null,
  name text not null,
  subject text not null,
  body_html text not null,
  description text,
  is_active boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_email_templates_updated_at on public.email_templates;
create trigger trg_email_templates_updated_at
  before update on public.email_templates
  for each row execute function public.set_updated_at();

alter table public.email_templates enable row level security;

drop policy if exists "email_templates_admin_manage" on public.email_templates;
create policy "email_templates_admin_manage" on public.email_templates
  for all using (public.is_admin());

-- 11. Website Content Management (CMS)
create table if not exists public.site_content (
  id uuid primary key default gen_random_uuid(),
  section_key text unique not null,
  title text not null,
  content jsonb not null default '{}'::jsonb,
  is_published boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_site_content_updated_at on public.site_content;
create trigger trg_site_content_updated_at
  before update on public.site_content
  for each row execute function public.set_updated_at();

alter table public.site_content enable row level security;

drop policy if exists "site_content_select_public" on public.site_content;
create policy "site_content_select_public" on public.site_content
  for select using (is_published = true or public.is_admin());

drop policy if exists "site_content_admin_manage" on public.site_content;
create policy "site_content_admin_manage" on public.site_content
  for all using (public.is_admin());

-- 12. Platform Settings
create table if not exists public.platform_settings (
  id uuid primary key default gen_random_uuid(),
  setting_key text unique not null,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_platform_settings_updated_at on public.platform_settings;
create trigger trg_platform_settings_updated_at
  before update on public.platform_settings
  for each row execute function public.set_updated_at();

alter table public.platform_settings enable row level security;

drop policy if exists "platform_settings_select_public" on public.platform_settings;
create policy "platform_settings_select_public" on public.platform_settings
  for select using (true);

drop policy if exists "platform_settings_super_admin_manage" on public.platform_settings;
create policy "platform_settings_super_admin_manage" on public.platform_settings
  for all using (public.is_admin());

-- 13. Configurable Role Permissions (managed by Super Admin)
create table if not exists public.role_permissions (
  role text primary key,
  permissions jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_role_permissions_updated_at on public.role_permissions;
create trigger trg_role_permissions_updated_at
  before update on public.role_permissions
  for each row execute function public.set_updated_at();

alter table public.role_permissions enable row level security;

drop policy if exists "role_permissions_mod_select" on public.role_permissions;
create policy "role_permissions_mod_select" on public.role_permissions
  for select using (public.is_moderator_or_admin());

drop policy if exists "role_permissions_super_admin_manage" on public.role_permissions;
create policy "role_permissions_super_admin_manage" on public.role_permissions
  for all using (public.is_super_admin());

-- 14. Seed default email templates, site content, platform settings, and role permissions
insert into public.email_templates (template_key, name, subject, body_html, description)
values
  ('submission_received', 'Submission Received', 'We received your submission for {{product_name}}', '<p>Hello {{recipient_name}},</p><p>Thank you for submitting <strong>{{product_name}}</strong> to NaijaDirectory. Our editorial team will review your listing shortly.</p>', 'Sent automatically when a founder or community member submits a product.'),
  ('submission_approved', 'Submission Approved', '{{product_name}} has been approved on NaijaDirectory', '<p>Hello {{recipient_name}},</p><p>Great news! Your submission for <strong>{{product_name}}</strong> has been approved and is ready for publication.</p>', 'Sent when an administrator approves a submission.'),
  ('product_published', 'Product Published', '{{product_name}} is now live on NaijaDirectory!', '<p>Hello {{recipient_name}},</p><p><strong>{{product_name}}</strong> is now live and discoverable on NaijaDirectory. <a href="{{product_url}}">View your listing</a>.</p>', 'Sent when a product is published to the public directory.'),
  ('changes_requested', 'Changes Requested', 'Action needed: updates requested for {{product_name}}', '<p>Hello {{recipient_name}},</p><p>Our review team requested a few updates before publishing <strong>{{product_name}}</strong>:</p><blockquote>{{review_notes}}</blockquote><p>Please update and resubmit from your dashboard.</p>', 'Sent when an administrator requests changes on a submission.'),
  ('submission_rejected', 'Submission Rejected', 'Update on your {{product_name}} submission', '<p>Hello {{recipient_name}},</p><p>Unfortunately, <strong>{{product_name}}</strong> could not be approved for NaijaDirectory at this time.</p><blockquote>{{review_notes}}</blockquote>', 'Sent when a submission is rejected.'),
  ('product_suspended', 'Product Suspended', 'Important notice regarding {{product_name}}', '<p>Hello {{recipient_name}},</p><p>Your listing for <strong>{{product_name}}</strong> has been temporarily suspended from the public directory.</p><blockquote>{{review_notes}}</blockquote>', 'Sent when a published product is suspended.'),
  ('ownership_claim_decision', 'Ownership Claim Decision', 'Ownership claim update for {{product_name}}', '<p>Hello {{recipient_name}},</p><p>Your ownership claim for <strong>{{product_name}}</strong> has been <strong>{{decision}}</strong>.</p><p>{{review_notes}}</p>', 'Sent when a product ownership claim is approved or rejected.')
on conflict (template_key) do nothing;

insert into public.site_content (section_key, title, content, is_published)
values
  ('homepage_announcement', 'Homepage Announcement Banner', '{"badge": "Discover Nigerian Tech", "message": "Explore verified SaaS, AI, Fintech & Developer Tools built by Nigerian founders.", "ctaLabel": "Submit a Product", "ctaUrl": "/dashboard/products/new"}'::jsonb, true),
  ('homepage_featured', 'Homepage Featured Section', '{"heading": "Featured Nigerian Products", "subheading": "Handpicked digital products making an impact across Africa and globally."}'::jsonb, true),
  ('promotional_banner', 'Promotional Banner', '{"enabled": false, "title": "Launch Week is Here", "description": "Schedule your product launch on NaijaDirectory.", "ctaLabel": "View Launches", "ctaUrl": "/launches"}'::jsonb, false),
  ('about_page', 'About Page Content', '{"headline": "Built in Nigeria. Discovered Everywhere.", "mission": "NaijaDirectory is the authoritative discovery platform for Nigerian-built digital products, software businesses, SaaS platforms, AI tools, fintech solutions, and APIs."}'::jsonb, true),
  ('faq_items', 'Frequently Asked Questions', '{"items": [{"question": "Who can submit a product?", "answer": "Founders, builders, and community members can submit genuinely digital products with a verifiable Nigerian connection."}, {"question": "Are standard listings free?", "answer": "Yes. Standard directory listings and featured spotlights are curated by our editorial team at no cost."}]}'::jsonb, true),
  ('editorial_announcements', 'Editorial Announcements', '{"title": "Editorial Guidelines Update", "body": "All submissions are reviewed for digital product authenticity, working product presence, and Nigerian builder verification."}'::jsonb, true)
on conflict (section_key) do nothing;

insert into public.platform_settings (setting_key, value)
values
  ('branding', '{"platformName": "NaijaDirectory", "tagline": "Discover Nigerian-Built Digital Products", "logoUrl": "", "primaryColor": "#0F5132"}'::jsonb),
  ('seo_defaults', '{"defaultTitle": "NaijaDirectory — Nigerian Digital Products & Software Directory", "defaultDescription": "Discover Nigerian-built SaaS, AI tools, fintech solutions, APIs, and digital products.", "ogImageUrl": ""}'::jsonb),
  ('submissions_config', '{"requireEmailVerification": true, "allowCommunitySubmissions": true, "autoFlagDuplicateDomains": true, "minDescriptionLength": 40}'::jsonb),
  ('moderation_config', '{"requireReviewApproval": false, "autoHideFlaggedReviews": false, "allowFounderResponses": true}'::jsonb),
  ('registration_config', '{"allowPublicRegistration": true, "requireTermsAcceptance": true}'::jsonb),
  ('security_config', '{"enforceTwoPersonRule": true, "auditAllAdminActions": true, "sessionTimeoutMinutes": 480}'::jsonb)
on conflict (setting_key) do nothing;

insert into public.role_permissions (role, permissions)
values
  ('moderator', '{"view_overview": true, "manage_submissions": true, "publish_products": false, "manage_products": false, "moderate_reviews": true, "manage_users": false, "manage_categories": false, "manage_featured": false, "manage_launches": false, "view_analytics": true, "manage_notifications": false, "manage_content": false, "manage_settings": false, "view_logs": false, "manage_admins": false}'::jsonb),
  ('admin', '{"view_overview": true, "manage_submissions": true, "publish_products": true, "manage_products": true, "moderate_reviews": true, "manage_users": true, "manage_categories": true, "manage_featured": true, "manage_launches": true, "view_analytics": true, "manage_notifications": true, "manage_content": true, "manage_settings": true, "view_logs": true, "manage_admins": false}'::jsonb),
  ('super_admin', '{"view_overview": true, "manage_submissions": true, "publish_products": true, "manage_products": true, "moderate_reviews": true, "manage_users": true, "manage_categories": true, "manage_featured": true, "manage_launches": true, "view_analytics": true, "manage_notifications": true, "manage_content": true, "manage_settings": true, "view_logs": true, "manage_admins": true}'::jsonb)
on conflict (role) do nothing;
