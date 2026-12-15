create policy "ap msg participants" on public.ap_messages for all to authenticated
  using (exists (select 1 from public.ap_conversations c where c.id = conversation_id
                 and (c.buyer_id = auth.uid() or c.owner_id = auth.uid())) or public.ap_is_admin())
  with check (sender_id = auth.uid() and exists (select 1 from public.ap_conversations c
                 where c.id = conversation_id and (c.buyer_id = auth.uid() or c.owner_id = auth.uid())));
drop policy if exists "ap notif own read" on public.ap_notifications;
create policy "ap notif own read" on public.ap_notifications for select to authenticated
  using (user_id = auth.uid() or public.ap_is_admin());
drop policy if exists "ap notif own update" on public.ap_notifications;
create policy "ap notif own update" on public.ap_notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "ap notif auth insert" on public.ap_notifications;
create policy "ap notif auth insert" on public.ap_notifications for insert to authenticated
  with check (true);
drop policy if exists "ap reviews public read" on public.ap_reviews;
create policy "ap reviews public read" on public.ap_reviews for select using (true);
drop policy if exists "ap reviews own write" on public.ap_reviews;
create policy "ap reviews own write" on public.ap_reviews for insert to authenticated
  with check (reviewer_id = auth.uid());
drop policy if exists "ap reviews own delete" on public.ap_reviews;
create policy "ap reviews own delete" on public.ap_reviews for delete to authenticated
  using (reviewer_id = auth.uid() or public.ap_is_admin());
drop policy if exists "ap saved own" on public.ap_saved_searches;
create policy "ap saved own" on public.ap_saved_searches for all to authenticated
  using (user_id = auth.uid() or public.ap_is_admin())
  with check (user_id = auth.uid() or public.ap_is_admin());
drop policy if exists "ap blog public read" on public.ap_blog_posts;
create policy "ap blog public read" on public.ap_blog_posts for select
  using (published or public.ap_is_admin());
drop policy if exists "ap blog admin write" on public.ap_blog_posts;
create policy "ap blog admin write" on public.ap_blog_posts for all to authenticated
  using (public.ap_is_admin()) with check (public.ap_is_admin());
