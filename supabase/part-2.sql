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
