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
