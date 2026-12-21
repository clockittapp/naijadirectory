-- 0008_blog_cms.sql
-- Database-backed Blog CMS table so admins can create, edit, publish, and manage blog posts from /admin/blog.

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  seo_title text not null,
  meta_description text not null,
  focus_keyword text not null default '',
  keywords text[] not null default array[]::text[],
  category text not null default 'Ecosystem Guide',
  author text not null default 'NaijaDirectory Editorial',
  reading_time_minutes integer not null default 5 check (reading_time_minutes >= 1 and reading_time_minutes <= 60),
  cover_image_url text not null default '/images/blog/nigerian-tech-startups-cover.svg',
  cover_image_alt text not null default '',
  intro_paragraphs jsonb not null default '[]'::jsonb,
  companies jsonb not null default '[]'::jsonb,
  sections jsonb not null default '[]'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  editorial_note text not null default '',
  is_published boolean not null default false,
  published_at date not null default current_date,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_blog_posts_published_at
  on public.blog_posts(is_published, published_at desc);

drop trigger if exists trg_blog_posts_updated_at on public.blog_posts;
create trigger trg_blog_posts_updated_at
  before update on public.blog_posts
  for each row execute function public.set_updated_at();

alter table public.blog_posts enable row level security;

drop policy if exists "blog_posts_select_public" on public.blog_posts;
create policy "blog_posts_select_public" on public.blog_posts
  for select using (is_published = true or public.is_moderator_or_admin());

drop policy if exists "blog_posts_admin_manage" on public.blog_posts;
create policy "blog_posts_admin_manage" on public.blog_posts
  for all using (public.is_admin());
