-- 0001_enums_and_extensions.sql
-- NaijaDirectory PostgreSQL extensions and controlled enum types

create extension if not exists "pgcrypto";

do $$ begin
  create type public.user_role as enum ('member', 'founder', 'moderator', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.pricing_model as enum ('free', 'freemium', 'paid', 'open_source', 'contact');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.availability_status as enum ('live', 'beta', 'waitlist', 'coming_soon');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.nigerian_connection_type as enum ('nigerian_founded', 'nigerian_built', 'nigerian_origin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.publication_status as enum ('draft', 'approved', 'published', 'suspended', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.submission_status as enum (
    'draft',
    'pending',
    'under_review',
    'changes_requested',
    'approved',
    'published',
    'rejected',
    'suspended',
    'archived'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.submission_type as enum ('founder', 'community');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.launch_status as enum ('draft', 'scheduled', 'pending', 'published', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.moderation_content_status as enum ('active', 'hidden', 'removed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.collection_visibility as enum ('public', 'private');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum ('open', 'in_review', 'resolved', 'dismissed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ownership_role as enum ('owner', 'co_founder', 'team_member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.company_membership_role as enum ('owner', 'admin', 'member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_event_type as enum ('impression', 'detail_view', 'outbound_click', 'vote', 'review', 'share');
exception when duplicate_object then null; end $$;

