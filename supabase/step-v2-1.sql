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
