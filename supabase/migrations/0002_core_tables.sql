-- 0002_core_tables.sql
-- NaijaDirectory core relational schema, constraints, indexes, and triggers

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. profiles (extends auth.users; role is strictly server-controlled)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  avatar_url text,
  bio text,
  location text,
  website_url text,
  social_links jsonb not null default '{}'::jsonb,
  role public.user_role not null default 'member',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_username_format check (username ~ '^[a-z0-9][a-z0-9_-]{2,31}$')
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile on Supabase Auth signup (never trusts client role)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
  display text;
begin
  base_username := lower(regexp_replace(
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1), 'builder'),
    '[^a-z0-9_-]',
    '',
    'g'
  ));
  if length(base_username) < 3 then
    base_username := 'builder';
  end if;
  base_username := left(base_username, 22);
  final_username := base_username || '_' || substr(replace(new.id::text, '-', ''), 1, 6);
  display := coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1), 'Nigerian Builder');

  insert into public.profiles (id, username, display_name, avatar_url, role)
  values (
    new.id,
    final_username,
    display,
    new.raw_user_meta_data->>'avatar_url',
    'member'
  )
  on conflict (id) do nothing;

  insert into public.notification_preferences (profile_id)
  values (new.id)
  on conflict (profile_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. companies & founder_members
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text,
  website_url text,
  logo_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_companies_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();

create table if not exists public.founder_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  membership_role public.company_membership_role not null default 'member',
  created_at timestamptz not null default timezone('utc', now()),
  unique (company_id, profile_id)
);

-- 3. categories & tags
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  description text,
  icon text,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null
);

-- 4. products & related tables
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  tagline text not null,
  short_description text not null,
  full_description text not null,
  website_url text not null,
  canonical_domain text not null,
  logo_url text,
  primary_category_id uuid not null references public.categories(id),
  company_id uuid references public.companies(id) on delete set null,
  pricing_model public.pricing_model not null default 'freemium',
  platforms text[] not null default array['web']::text[],
  availability_status public.availability_status not null default 'live',
  nigerian_connection_type public.nigerian_connection_type not null,
  nigerian_connection_description text not null,
  verification_status public.verification_status not null default 'unverified',
  publication_status public.publication_status not null default 'draft',
  is_featured boolean not null default false,
  submitted_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_products_publication_status on public.products(publication_status);
create index if not exists idx_products_primary_category on public.products(primary_category_id);
create index if not exists idx_products_canonical_domain on public.products(canonical_domain);
create index if not exists idx_products_published_at on public.products(published_at desc);

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create table if not exists public.product_categories (
  product_id uuid not null references public.products(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (product_id, category_id)
);

create table if not exists public.product_owners (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  ownership_role public.ownership_role not null default 'owner',
  verification_status public.verification_status not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  unique (product_id, profile_id)
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.product_tags (
  product_id uuid not null references public.products(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (product_id, tag_id)
);

create table if not exists public.product_platforms (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  platform_key text not null,
  platform_url text,
  unique (product_id, platform_key)
);

-- 5. product_submissions & verification_records
create table if not exists public.product_submissions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  submission_type public.submission_type not null,
  status public.submission_status not null default 'draft',
  submitted_payload jsonb not null,
  review_notes text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_product_submissions_status on public.product_submissions(status);
create index if not exists idx_product_submissions_submitter on public.product_submissions(submitted_by);

create trigger trg_product_submissions_updated_at
  before update on public.product_submissions
  for each row execute function public.set_updated_at();

create table if not exists public.verification_records (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  verification_type text not null,
  status public.verification_status not null default 'pending',
  evidence_reference text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

-- 6. product_votes & reviews
create table if not exists public.product_votes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (product_id, profile_id)
);

create index if not exists idx_product_votes_product on public.product_votes(product_id);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text not null,
  body text not null,
  usage_context text,
  founder_response text,
  founder_response_at timestamptz,
  status public.moderation_content_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (product_id, profile_id)
);

create index if not exists idx_reviews_product on public.reviews(product_id);

create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

-- 7. launches, launch_votes & comments
create table if not exists public.launches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  slug text unique not null,
  title text not null,
  description text not null,
  launch_date date,
  status public.launch_status not null default 'draft',
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_launches_status_date on public.launches(status, launch_date desc);

create trigger trg_launches_updated_at
  before update on public.launches
  for each row execute function public.set_updated_at();

create table if not exists public.launch_votes (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references public.launches(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (launch_id, profile_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  launch_id uuid not null references public.launches(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  body text not null,
  status public.moderation_content_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_comments_launch on public.comments(launch_id);

create trigger trg_comments_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- 8. bookmarks, follows, collections, product_updates
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (profile_id, product_id)
);

create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_profile_id uuid not null references public.profiles(id) on delete cascade,
  followed_profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (follower_profile_id, followed_profile_id),
  constraint follows_no_self_follow check (follower_profile_id <> followed_profile_id)
);

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  slug text unique not null,
  description text,
  visibility public.collection_visibility not null default 'public',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_collections_updated_at
  before update on public.collections
  for each row execute function public.set_updated_at();

create table if not exists public.collection_products (
  collection_id uuid not null references public.collections(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (collection_id, product_id)
);

create table if not exists public.product_updates (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  published_at timestamptz,
  status public.publication_status not null default 'draft',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_product_updates_updated_at
  before update on public.product_updates
  for each row execute function public.set_updated_at();

-- 9. notifications & notification_preferences
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  target_url text,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_profile_unread on public.notifications(profile_id, read_at);

create table if not exists public.notification_preferences (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  email_product_updates boolean not null default true,
  email_comments boolean not null default true,
  email_launch_updates boolean not null default true,
  email_platform_announcements boolean not null default false,
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_notification_preferences_updated_at
  before update on public.notification_preferences
  for each row execute function public.set_updated_at();

-- 10. reports, audit_logs, product_events
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_profile_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null,
  target_id uuid not null,
  reason text not null,
  details text,
  status public.report_status not null default 'open',
  assigned_to uuid references public.profiles(id) on delete set null,
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reports_status on public.reports(status);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);

create table if not exists public.product_events (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  event_type public.product_event_type not null,
  visitor_key text not null,
  referrer text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_product_events_product_type on public.product_events(product_id, event_type, created_at desc);

