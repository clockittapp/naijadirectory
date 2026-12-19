-- 0005_data_deletion_requests.sql
-- User data deletion requests for privacy compliance

create table if not exists public.data_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  email text not null,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'in_review', 'completed', 'rejected')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_data_deletion_requests_status
  on public.data_deletion_requests(status, created_at desc);

create trigger trg_data_deletion_requests_updated_at
  before update on public.data_deletion_requests
  for each row execute function public.set_updated_at();

alter table public.data_deletion_requests enable row level security;

-- Authenticated users can view their own requests; admins can view and manage all requests
create policy "data_deletion_requests_select_own_or_admin" on public.data_deletion_requests
  for select using (profile_id = auth.uid() or public.is_admin());

create policy "data_deletion_requests_admin_update" on public.data_deletion_requests
  for update using (public.is_admin());
