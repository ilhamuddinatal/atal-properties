create table if not exists public.ap_property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.ap_properties(id) on delete cascade,
  url text not null, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists ap_images_property_idx on public.ap_property_images(property_id, sort_order);

create table if not exists public.ap_favorites (
  user_id uuid not null references public.ap_profiles(id) on delete cascade,
  property_id uuid not null references public.ap_properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table if not exists public.ap_reports (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.ap_properties(id) on delete set null,
  property_ref text,
  reporter_id uuid references public.ap_profiles(id) on delete set null,
  reason text not null check (reason in ('fake','scam','wrong_price','wrong_location','sold_rented','inappropriate','other')),
  message text,
  status text not null default 'open' check (status in ('open','resolved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.ap_locations (
  id bigint generated always as identity primary key,
  province_en text not null, province_ps text not null,
  capital_en text, capital_ps text,
  district_en text, district_ps text,
  active boolean not null default true,
  unique (province_en, district_en)
);

create table if not exists public.ap_settings (
  key text primary key, value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create or replace function public.ap_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ap_profiles
                 where id = auth.uid() and role in ('admin','super_admin') and not suspended);
$$;

create or replace function public.ap_increment_views(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.ap_properties set views = views + 1 where id = p_id and status = 'active';
$$;
grant execute on function public.ap_increment_views(uuid) to anon, authenticated;

