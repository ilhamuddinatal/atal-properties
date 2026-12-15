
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

