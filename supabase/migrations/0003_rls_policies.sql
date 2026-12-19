-- 0003_rls_policies.sql
-- Row Level Security (RLS) policies for every exposed table (PRD Section 10.1 & 10.2)

-- Security helper functions (evaluated server-side inside Postgres)
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_moderator_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role in ('moderator', 'admin') from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_product_owner(target_product_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.product_owners po
    where po.product_id = target_product_id
      and po.profile_id = auth.uid()
      and po.verification_status = 'verified'
  );
$$;

-- Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.founder_members enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.products enable row level security;
alter table public.product_categories enable row level security;
alter table public.product_owners enable row level security;
alter table public.product_images enable row level security;
alter table public.product_tags enable row level security;
alter table public.product_platforms enable row level security;
alter table public.product_submissions enable row level security;
alter table public.verification_records enable row level security;
alter table public.product_votes enable row level security;
alter table public.reviews enable row level security;
alter table public.launches enable row level security;
alter table public.launch_votes enable row level security;
alter table public.comments enable row level security;
alter table public.bookmarks enable row level security;
alter table public.follows enable row level security;
alter table public.collections enable row level security;
alter table public.collection_products enable row level security;
alter table public.product_updates enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.reports enable row level security;
alter table public.audit_logs enable row level security;
alter table public.product_events enable row level security;

-- PROFILES: Publicly readable; users update own non-role fields; only admins change roles
create policy "profiles_select_public" on public.profiles
  for select using (true);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin());

-- COMPANIES & FOUNDER_MEMBERS
create policy "companies_select_public" on public.companies
  for select using (true);

create policy "companies_manage_member_or_admin" on public.companies
  for all using (
    public.is_admin()
    or exists (
      select 1 from public.founder_members fm
      where fm.company_id = id and fm.profile_id = auth.uid() and fm.membership_role in ('owner', 'admin')
    )
  );

create policy "founder_members_select_public" on public.founder_members
  for select using (true);

create policy "founder_members_admin_manage" on public.founder_members
  for all using (public.is_admin());

-- CATEGORIES & TAGS
create policy "categories_select_active_or_admin" on public.categories
  for select using (is_active = true or public.is_moderator_or_admin());

create policy "categories_admin_manage" on public.categories
  for all using (public.is_admin());

create policy "tags_select_public" on public.tags
  for select using (true);

create policy "tags_admin_manage" on public.tags
  for all using (public.is_admin());

-- PRODUCTS: Only published products are public; owners & moderators/admins can view/manage appropriately
create policy "products_select_published_or_authorized" on public.products
  for select using (
    publication_status = 'published'
    or public.is_product_owner(id)
    or public.is_moderator_or_admin()
    or submitted_by = auth.uid()
  );

create policy "products_update_owner_non_status" on public.products
  for update using (public.is_product_owner(id) or public.is_admin())
  with check (
    public.is_admin()
    or (
      public.is_product_owner(id)
      and publication_status = (select p.publication_status from public.products p where p.id = id)
      and verification_status = (select p.verification_status from public.products p where p.id = id)
      and is_featured = (select p.is_featured from public.products p where p.id = id)
    )
  );

create policy "products_insert_admin_only" on public.products
  for insert with check (public.is_admin());

create policy "products_delete_admin_only" on public.products
  for delete using (public.is_admin());

-- PRODUCT RELATIONS
create policy "product_categories_select_public" on public.product_categories
  for select using (
    exists (select 1 from public.products p where p.id = product_id and (p.publication_status = 'published' or public.is_product_owner(p.id) or public.is_moderator_or_admin()))
  );

create policy "product_categories_manage" on public.product_categories
  for all using (public.is_product_owner(product_id) or public.is_admin());

create policy "product_owners_select_public" on public.product_owners
  for select using (verification_status = 'verified' or profile_id = auth.uid() or public.is_moderator_or_admin());

create policy "product_owners_admin_manage" on public.product_owners
  for all using (public.is_admin());

create policy "product_images_select_public" on public.product_images
  for select using (
    exists (select 1 from public.products p where p.id = product_id and (p.publication_status = 'published' or public.is_product_owner(p.id) or public.is_moderator_or_admin()))
  );

create policy "product_images_manage" on public.product_images
  for all using (public.is_product_owner(product_id) or public.is_admin());

create policy "product_tags_select_public" on public.product_tags
  for select using (true);

create policy "product_tags_manage" on public.product_tags
  for all using (public.is_product_owner(product_id) or public.is_admin());

create policy "product_platforms_select_public" on public.product_platforms
  for select using (true);

create policy "product_platforms_manage" on public.product_platforms
  for all using (public.is_product_owner(product_id) or public.is_admin());

-- PRODUCT SUBMISSIONS: Submitters can view/create drafts; cannot self-approve
create policy "submissions_select_own_or_mod" on public.product_submissions
  for select using (submitted_by = auth.uid() or public.is_moderator_or_admin());

create policy "submissions_insert_own" on public.product_submissions
  for insert with check (
    submitted_by = auth.uid()
    and status in ('draft', 'pending')
  );

create policy "submissions_update_own_draft_or_mod" on public.product_submissions
  for update using (
    (submitted_by = auth.uid() and status in ('draft', 'changes_requested'))
    or public.is_moderator_or_admin()
  )
  with check (
    (submitted_by = auth.uid() and status in ('draft', 'pending'))
    or (public.is_moderator_or_admin() and submitted_by <> auth.uid())
    or public.is_admin()
  );

-- VERIFICATION RECORDS: Private evidence; only submitter (own) or moderator/admin
create policy "verification_select_own_or_mod" on public.verification_records
  for select using (profile_id = auth.uid() or public.is_moderator_or_admin());

create policy "verification_insert_own" on public.verification_records
  for insert with check (profile_id = auth.uid() and status = 'pending');

create policy "verification_mod_manage" on public.verification_records
  for update using (public.is_moderator_or_admin());

-- VOTES: Public counts, authenticated users manage only their own vote, cannot vote on own product
create policy "product_votes_select_public" on public.product_votes
  for select using (true);

create policy "product_votes_insert_own" on public.product_votes
  for insert with check (
    profile_id = auth.uid()
    and not public.is_product_owner(product_id)
  );

create policy "product_votes_delete_own" on public.product_votes
  for delete using (profile_id = auth.uid());

-- REVIEWS: Active reviews public; users manage own review; verified product owners can update founder_response
create policy "reviews_select_active_or_own" on public.reviews
  for select using (status = 'active' or profile_id = auth.uid() or public.is_moderator_or_admin());

create policy "reviews_insert_own" on public.reviews
  for insert with check (profile_id = auth.uid() and not public.is_product_owner(product_id));

create policy "reviews_update_own_or_mod" on public.reviews
  for update using (profile_id = auth.uid() or public.is_moderator_or_admin() or public.is_product_owner(product_id));

create policy "reviews_delete_own_or_admin" on public.reviews
  for delete using (profile_id = auth.uid() or public.is_admin());

-- LAUNCHES, LAUNCH_VOTES & COMMENTS
create policy "launches_select_public_or_owner" on public.launches
  for select using (
    status in ('scheduled', 'published', 'completed')
    or submitted_by = auth.uid()
    or public.is_product_owner(product_id)
    or public.is_moderator_or_admin()
  );

create policy "launches_insert_owner" on public.launches
  for insert with check (submitted_by = auth.uid() and public.is_product_owner(product_id));

create policy "launches_update_owner_or_mod" on public.launches
  for update using (public.is_product_owner(product_id) or public.is_moderator_or_admin());

create policy "launch_votes_select_public" on public.launch_votes
  for select using (true);

create policy "launch_votes_insert_own" on public.launch_votes
  for insert with check (profile_id = auth.uid());

create policy "launch_votes_delete_own" on public.launch_votes
  for delete using (profile_id = auth.uid());

create policy "comments_select_active_or_own" on public.comments
  for select using (status = 'active' or profile_id = auth.uid() or public.is_moderator_or_admin());

create policy "comments_insert_own" on public.comments
  for insert with check (profile_id = auth.uid());

create policy "comments_update_own_or_mod" on public.comments
  for update using (profile_id = auth.uid() or public.is_moderator_or_admin());

create policy "comments_delete_own_or_admin" on public.comments
  for delete using (profile_id = auth.uid() or public.is_admin());

-- BOOKMARKS, FOLLOWS, COLLECTIONS, PRODUCT_UPDATES
create policy "bookmarks_own_only" on public.bookmarks
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "follows_select_public" on public.follows
  for select using (true);

create policy "follows_manage_own" on public.follows
  for insert with check (follower_profile_id = auth.uid() and follower_profile_id <> followed_profile_id);

create policy "follows_delete_own" on public.follows
  for delete using (follower_profile_id = auth.uid());

create policy "collections_select_public_or_own" on public.collections
  for select using (visibility = 'public' or profile_id = auth.uid());

create policy "collections_manage_own" on public.collections
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

create policy "collection_products_select" on public.collection_products
  for select using (
    exists (select 1 from public.collections c where c.id = collection_id and (c.visibility = 'public' or c.profile_id = auth.uid()))
  );

create policy "collection_products_manage_own" on public.collection_products
  for all using (
    exists (select 1 from public.collections c where c.id = collection_id and c.profile_id = auth.uid())
  );

create policy "product_updates_select" on public.product_updates
  for select using (status = 'published' or public.is_product_owner(product_id) or public.is_moderator_or_admin());

create policy "product_updates_manage_owner" on public.product_updates
  for all using (public.is_product_owner(product_id) or public.is_admin());

-- NOTIFICATIONS & PREFERENCES
create policy "notifications_own_only" on public.notifications
  for select using (profile_id = auth.uid());

create policy "notifications_update_own" on public.notifications
  for update using (profile_id = auth.uid());

create policy "notification_prefs_own_only" on public.notification_preferences
  for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- REPORTS, AUDIT LOGS, PRODUCT EVENTS
create policy "reports_insert_authenticated" on public.reports
  for insert with check (reporter_profile_id = auth.uid());

create policy "reports_select_own_or_mod" on public.reports
  for select using (reporter_profile_id = auth.uid() or public.is_moderator_or_admin());

create policy "reports_mod_update" on public.reports
  for update using (public.is_moderator_or_admin());

-- Audit logs: readable by admins only, never updated or deleted by clients
create policy "audit_logs_admin_select" on public.audit_logs
  for select using (public.is_admin());

-- Product events: readable by product owners & admins; inserts should go through server-side API
create policy "product_events_select_owner_or_admin" on public.product_events
  for select using (public.is_product_owner(product_id) or public.is_admin());

