-- 0004_posthog_analytics.sql
-- PostHog-compatible analytics events stored in Supabase PostgreSQL

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  distinct_id text not null,
  profile_id uuid references public.profiles(id) on delete set null,
  session_id text,
  path text,
  referrer text,
  properties jsonb not null default '{}'::jsonb,
  user_properties jsonb not null default '{}'::jsonb,
  source text not null default 'web' check (source in ('web', 'server', 'posthog_webhook')),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_analytics_events_name_created
  on public.analytics_events(event_name, created_at desc);

create index if not exists idx_analytics_events_distinct_created
  on public.analytics_events(distinct_id, created_at desc);

create index if not exists idx_analytics_events_profile_created
  on public.analytics_events(profile_id, created_at desc)
  where profile_id is not null;

alter table public.analytics_events enable row level security;

-- Only admins can read raw analytics events; inserts go through server-side API (service role)
create policy "analytics_events_admin_select" on public.analytics_events
  for select using (public.is_admin());
