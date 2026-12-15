create index if not exists ap_notif_user_idx on public.ap_notifications(user_id, is_read, created_at desc);
create table if not exists public.ap_reviews (
  id uuid primary key default gen_random_uuid(),
  reviewer_id uuid not null references public.ap_profiles(id) on delete cascade,
  target_id uuid not null references public.ap_profiles(id) on delete cascade,
  property_id uuid references public.ap_properties(id) on delete set null,
  rating int not null check (rating between 1 and 5),
  comment_ps text not null default '',
  comment_en text not null default '',
  created_at timestamptz not null default now(),
  unique (reviewer_id, target_id),
  check (reviewer_id <> target_id)
);
create index if not exists ap_reviews_target_idx on public.ap_reviews(target_id, created_at desc);
create table if not exists public.ap_saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.ap_profiles(id) on delete cascade,
  name text not null default '',
  criteria jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ap_saved_user_idx on public.ap_saved_searches(user_id, created_at desc);
create table if not exists public.ap_blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_ps text not null default '',
  title_en text not null default '',
  excerpt_ps text not null default '',
  excerpt_en text not null default '',
  body_ps text not null default '',
  body_en text not null default '',
  cover_url text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.ap_price_history (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.ap_properties(id) on delete cascade,
  old_price numeric not null,
  new_price numeric not null,
  currency text not null default 'AFN',
  created_at timestamptz not null default now()
);
create index if not exists ap_price_hist_idx on public.ap_price_history(property_id, created_at desc);
