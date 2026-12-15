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
