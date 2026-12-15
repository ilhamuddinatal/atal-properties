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
