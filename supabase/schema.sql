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

-- Auto-create profile on signup
create or replace function public.ap_handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.ap_profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.email,''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists ap_on_auth_user_created on auth.users;
create trigger ap_on_auth_user_created after insert on auth.users
  for each row execute function public.ap_handle_new_user();

alter table public.ap_profiles enable row level security;
alter table public.ap_properties enable row level security;
alter table public.ap_property_images enable row level security;
alter table public.ap_favorites enable row level security;
alter table public.ap_reports enable row level security;
alter table public.ap_locations enable row level security;
alter table public.ap_settings enable row level security;

-- Public read: active listings + their images + locations/settings
drop policy if exists "ap public read active" on public.ap_properties;
create policy "ap public read active" on public.ap_properties for select using (status = 'active' or owner_id = auth.uid() or public.ap_is_admin());
drop policy if exists "ap public read images" on public.ap_property_images;
create policy "ap public read images" on public.ap_property_images for select using (true);
drop policy if exists "ap public read locations" on public.ap_locations;
create policy "ap public read locations" on public.ap_locations for select using (active);
drop policy if exists "ap public read settings" on public.ap_settings;
create policy "ap public read settings" on public.ap_settings for select using (true);
drop policy if exists "ap public read profiles" on public.ap_profiles;
create policy "ap public read profiles" on public.ap_profiles for select using (true);

-- Owner CRUD own properties (cannot self-approve: status changes to active only by admin)
drop policy if exists "ap owner insert" on public.ap_properties;
create policy "ap owner insert" on public.ap_properties for insert to authenticated
  with check (owner_id = auth.uid() and status in ('draft','pending'));
drop policy if exists "ap owner update" on public.ap_properties;
create policy "ap owner update" on public.ap_properties for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid() and status in ('draft','pending','sold','rented','archived'));
drop policy if exists "ap owner delete" on public.ap_properties;
create policy "ap owner delete" on public.ap_properties for delete to authenticated using (owner_id = auth.uid());
drop policy if exists "ap owner images" on public.ap_property_images;
create policy "ap owner images" on public.ap_property_images for all to authenticated
  using (exists (select 1 from public.ap_properties p where p.id = property_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.ap_properties p where p.id = property_id and p.owner_id = auth.uid()));

-- Profiles: own row editable, role cannot be self-escalated (enforced by trigger below)
drop policy if exists "ap own profile insert" on public.ap_profiles;
create policy "ap own profile insert" on public.ap_profiles for insert to authenticated with check (id = auth.uid() and role in ('user','owner','agent'));
drop policy if exists "ap own profile update" on public.ap_profiles;
create policy "ap own profile update" on public.ap_profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.ap_block_role_escalation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.ap_is_admin() then
    new.role := old.role;
  end if;
  if new.verified is distinct from old.verified and not public.ap_is_admin() then
    new.verified := old.verified;
  end if;
  return new;
end $$;
drop trigger if exists ap_profile_guard on public.ap_profiles;
create trigger ap_profile_guard before update on public.ap_profiles
  for each row execute function public.ap_block_role_escalation();

-- Favorites: own only
drop policy if exists "ap own favorites" on public.ap_favorites;
create policy "ap own favorites" on public.ap_favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Reports: anyone can insert, only admin reads/manages
drop policy if exists "ap public insert reports" on public.ap_reports;
create policy "ap public insert reports" on public.ap_reports for insert to anon, authenticated with check (status = 'open');

-- Admin all
do $$
declare tbl text;
begin
  foreach tbl in array array['ap_profiles','ap_properties','ap_property_images','ap_favorites','ap_reports','ap_locations','ap_settings']
  loop
    execute format('drop policy if exists "ap admin all %1$s" on public.%1$s', tbl);
    execute format('create policy "ap admin all %1$s" on public.%1$s for all using (public.ap_is_admin()) with check (public.ap_is_admin())', tbl);
  end loop;
end $$;

grant usage on schema public to anon, authenticated;
grant select on public.ap_properties, public.ap_property_images, public.ap_locations, public.ap_settings, public.ap_profiles to anon, authenticated;
grant insert on public.ap_reports to anon, authenticated;
grant select, insert, update, delete on public.ap_profiles, public.ap_properties, public.ap_property_images,
  public.ap_favorites, public.ap_reports, public.ap_locations, public.ap_settings to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Storage bucket for property photos (public read, authenticated upload to own folder)
insert into storage.buckets (id, name, public) values ('ap-media','ap-media',true)
on conflict (id) do nothing;
drop policy if exists "ap public read media" on storage.objects;
create policy "ap public read media" on storage.objects for select using (bucket_id = 'ap-media');
drop policy if exists "ap auth upload media" on storage.objects;
create policy "ap auth upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'ap-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "ap own delete media" on storage.objects;
create policy "ap own delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'ap-media' and ((storage.foldername(name))[1] = auth.uid()::text or public.ap_is_admin()));

-- Locations are seeded from afghanistan-locations.json in the app (lib/) for Phase 1;
-- ap_locations table is ready for admin-editable seed import later.
insert into public.ap_settings (key, value) values
  ('site', '{"name":"ATAL PROPERTIES","tagline_ps":"د خپل خوب کور پیدا کړئ","tagline_en":"Find Your Dream Property","whatsapp":"+93766448069","email":"ilhamuddinatal@gmail.com"}'::jsonb),
  ('limits', '{"free_listings":3,"listing_expiry_days":60,"max_photos":15}'::jsonb)
on conflict (key) do nothing;
