-- 0009_product_distribution_tracking.sql
-- Extends existing public.product_events table and enum for UTM attribution,
-- product views, unique views, outbound website clicks, shares, and campaign analytics.

alter type public.product_event_type add value if not exists 'product_view';
alter type public.product_event_type add value if not exists 'product_unique_view';
alter type public.product_event_type add value if not exists 'website_click';
alter type public.product_event_type add value if not exists 'social_share';
alter type public.product_event_type add value if not exists 'copy_link';

alter table public.product_events
  add column if not exists product_slug text,
  add column if not exists session_id text,
  add column if not exists source text,
  add column if not exists medium text,
  add column if not exists campaign text,
  add column if not exists landing_path text,
  add column if not exists device_type text;

create index if not exists idx_product_events_created_type
  on public.product_events(created_at desc, event_type);

create index if not exists idx_product_events_source_campaign
  on public.product_events(source, campaign, created_at desc);

create index if not exists idx_product_events_visitor_product
  on public.product_events(product_id, visitor_key, event_type, created_at desc);
