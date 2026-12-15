-- ATAL PROPERTIES — Phase 1 schema (ap_ prefixed so it can live inside the
-- existing ATAL CODE ACADEMY Supabase project, since both free projects are used).
-- Run the WHOLE file once in Supabase SQL Editor. Safe to re-run.
-- After running: create Ilhamuddin's auth user (Authentication > Users > Add user),
-- then set his role:  update public.ap_profiles set role='super_admin' where email='ilhamuddinatal@gmail.com';
-- (Insert the profile row first if the trigger did not: see bottom of file.)
-- Also create a PUBLIC storage bucket named: ap-media  (Storage > New bucket > Public)

create extension if not exists pgcrypto;

create table if not exists public.ap_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  whatsapp text,
  avatar_url text,
  company_name text,
  bio text,
  role text not null default 'user' check (role in ('user','owner','agent','admin','super_admin')),
  verified boolean not null default false,
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ap_properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.ap_profiles(id) on delete set null,
  listing_type text not null check (listing_type in ('rent','sale')),
  property_type text not null default 'house',
  title_ps text not null default '', title_en text not null default '',
  description_ps text not null default '', description_en text not null default '',
  price numeric not null default 0 check (price >= 0),
  currency text not null default 'AFN' check (currency in ('AFN','USD')),
  rent_period text check (rent_period in ('month','year','day')),
  bedrooms int not null default 0, bathrooms int not null default 0,
  kitchens int not null default 0, living_rooms int not null default 0,
  floors int not null default 0, area_m2 numeric not null default 0,
  land_area_m2 numeric, year_built int, furnished boolean not null default false,
  facilities text[] not null default '{}',
  video_url text,
  province_en text not null default '', province_ps text not null default '',
  district_en text not null default '', district_ps text not null default '',
  area text not null default '', address text,
  latitude double precision, longitude double precision,
  exact_location boolean not null default false,
  contact_name text not null default '', contact_phone text not null default '',
  contact_whatsapp text not null default '',
  status text not null default 'pending'
    check (status in ('draft','pending','active','rejected','suspended','sold','rented','expired','archived')),
  rejection_reason text,
  verified boolean not null default false,
  featured boolean not null default false,
  views bigint not null default 0,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ap_properties_status_idx on public.ap_properties(status, created_at desc);
create index if not exists ap_properties_search_idx on public.ap_properties(listing_type, property_type, province_en, district_en);
create index if not exists ap_properties_price_idx on public.ap_properties(price);
create index if not exists ap_properties_owner_idx on public.ap_properties(owner_id);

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

