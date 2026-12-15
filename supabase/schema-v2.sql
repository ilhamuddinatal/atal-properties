-- ATAL PROPERTIES Phase 2+3 schema (ap_ prefixed, lives in academy project).
-- Run step-v2-1.sql, step-v2-2.sql, ... in order in Supabase SQL Editor.
-- Safe to re-run. App degrades gracefully until these are installed.

alter table public.ap_properties add column if not exists is_featured boolean not null default false;
alter table public.ap_properties add column if not exists featured_until timestamptz;
alter table public.ap_properties add column if not exists tour_url text;
alter table public.ap_properties add column if not exists floor_plan_url text;
alter table public.ap_profiles add column if not exists agency_name text;
alter table public.ap_profiles add column if not exists license_no text;
alter table public.ap_profiles add column if not exists service_areas text[] not null default '{}';
update public.ap_properties set is_featured = featured where is_featured is distinct from featured;

create table if not exists public.ap_conversations (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.ap_properties(id) on delete set null,
  buyer_id uuid not null references public.ap_profiles(id) on delete cascade,
  owner_id uuid not null references public.ap_profiles(id) on delete cascade,
  property_title text not null default '',
  last_message text not null default '',
  last_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (property_id, buyer_id, owner_id)
);
create index if not exists ap_conv_buyer_idx on public.ap_conversations(buyer_id, last_at desc);
create index if not exists ap_conv_owner_idx on public.ap_conversations(owner_id, last_at desc);

create table if not exists public.ap_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ap_conversations(id) on delete cascade,
  sender_id uuid not null references public.ap_profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists ap_msg_conv_idx on public.ap_messages(conversation_id, created_at);

create table if not exists public.ap_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.ap_profiles(id) on delete cascade,
  type text not null default 'info',
  title_ps text not null default '',
  title_en text not null default '',
  body_ps text,
  body_en text,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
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

create or replace function public.ap_record_price_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.price is distinct from old.price then
    insert into public.ap_price_history (property_id, old_price, new_price, currency)
    values (new.id, old.price, new.price, new.currency);
  end if;
  return new;
end $$;
drop trigger if exists ap_price_history_trigger on public.ap_properties;
create trigger ap_price_history_trigger after update of price on public.ap_properties
  for each row execute function public.ap_record_price_change();

-- Role guard: postgres/service_role bypass (SQL Editor), users may self-promote
-- user -> owner/agent only; admin roles and verified stay admin-only.
create or replace function public.ap_block_role_escalation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if current_user in ('postgres','service_role','supabase_admin') then
    return new;
  end if;
  if new.role is distinct from old.role and not public.ap_is_admin() then
    if not (old.role in ('user','owner','agent') and new.role in ('user','owner','agent')) then
      new.role := old.role;
    end if;
  end if;
  if new.verified is distinct from old.verified and not public.ap_is_admin() then
    new.verified := old.verified;
  end if;
  return new;
end $$;

alter table public.ap_conversations enable row level security;
alter table public.ap_messages enable row level security;
alter table public.ap_notifications enable row level security;
alter table public.ap_reviews enable row level security;
alter table public.ap_saved_searches enable row level security;
alter table public.ap_blog_posts enable row level security;
alter table public.ap_price_history enable row level security;

drop policy if exists "ap conv participants" on public.ap_conversations;
create policy "ap conv participants" on public.ap_conversations for all to authenticated
  using (buyer_id = auth.uid() or owner_id = auth.uid() or public.ap_is_admin())
  with check (buyer_id = auth.uid() or owner_id = auth.uid() or public.ap_is_admin());
drop policy if exists "ap msg participants" on public.ap_messages;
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
drop policy if exists "ap price hist public read" on public.ap_price_history;
create policy "ap price hist public read" on public.ap_price_history for select using (true);

grant select, insert, update, delete on public.ap_conversations, public.ap_messages,
  public.ap_notifications, public.ap_saved_searches to authenticated;
grant select on public.ap_reviews, public.ap_blog_posts, public.ap_price_history to anon, authenticated;
grant insert, delete on public.ap_reviews to authenticated;
grant insert, update, delete on public.ap_blog_posts to authenticated;

insert into public.ap_blog_posts (slug, title_ps, title_en, excerpt_ps, excerpt_en, body_ps, body_en, published) values
('how-to-rent-house-afghanistan','په افغانستان کې کور څنګه په کرایه ونیسو؟','How to rent a house in Afghanistan','د کرایې کور موندلو، کتلو او تړون مهم ګامونه.','Key steps to find, inspect and agree on a rental home.','لومړی خپله بودیجه او سیمه وټاکئ. کور په خپلو سترګو وګورئ: اوبه، برېښنا، ګرمول او امنیت وڅېړئ. له خاوند سره په لیکلي ډول تړون وکړئ: کرایه، موده، پیشکي او د ترمیم مسؤلیت پکې ولیکئ. هېڅکله له نامعلوم کس سره له کتلو مخکې پیسې مه لېږئ.','First set your budget and area. Visit the house yourself: check water, electricity, heating and security. Make a written agreement with the owner covering rent, duration, deposit and who pays for repairs. Never send money to a stranger before seeing the property.',true) on conflict (slug) do nothing;
insert into public.ap_blog_posts (slug, title_ps, title_en, excerpt_ps, excerpt_en, body_ps, body_en, published) values
('buying-land-checklist','د ځمکې اخیستلو مخکې دا وګورئ','Checklist before buying land','قباله، حدود، لاره او اوبه — د ځمکې اخیستلو مهم ټکي.','Deed, boundaries, road access and water — what to verify.','د ځمکې قباله او اسناد وګورئ او په محکمه یا ښاروالۍ کې یې تایید کړئ. حدود په خپله اندازه کړئ، لارې او اوبو ته لاسرسی وڅېړئ، او له ګاونډیانو پوښتنه وکړئ چې ځمکه شخړه نه لري. پیسې یوازې له اسنادو له تایید وروسته ورکړئ.','Check the land deed and documents and verify them at the court or municipality. Measure the boundaries yourself, confirm road and water access, and ask neighbours whether the land has any dispute. Pay only after the documents are verified.',true) on conflict (slug) do nothing;
insert into public.ap_blog_posts (slug, title_ps, title_en, excerpt_ps, excerpt_en, body_ps, body_en, published) values
('sell-property-faster','خپل ملک څنګه ژر وپلورو؟','How to sell your property faster','ښه عکسونه، سمه بیه او روښانه معلومات پلور چټکوي.','Good photos, fair price and clear details sell faster.','په ورځ کې روښانه عکسونه واخلئ، ټولې کوټې وښایاست. بیه د سیمې له نورو ملکونو سره پرتله کړئ او واقعي یې وټاکئ. په اعلان کې مساحت، کوټې، اسانتیاوې او دقیق ځای ولیکئ. په ATAL PROPERTIES کې خپل ملک وړیا اضافه کړئ.','Take bright daytime photos of every room. Compare your price with similar properties nearby and keep it realistic. List area, rooms, facilities and exact location. Add your property free on ATAL PROPERTIES.',true)
on conflict (slug) do nothing;
