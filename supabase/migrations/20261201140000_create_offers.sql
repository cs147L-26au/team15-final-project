-- Offers: a buyer offers a price, the seller accepts, counters or declines,
-- and once accepted both sides check off payment and handoff. Selli never
-- moves money; it links buyers to the seller's preferred payment app.
--
-- Every change goes through a security definer function below, so a price
-- can't change after acceptance and nobody can act out of turn. Clients can
-- read offers they're part of, and nothing else.

-- ---------------------------------------------------------------------------
-- Payment methods: more apps, a preferred one, and private handles.
-- ---------------------------------------------------------------------------

alter table public.profiles drop constraint profiles_payment_methods_known;
alter table public.profiles
  add constraint profiles_payment_methods_known
    check (payment_methods <@ array['cash', 'venmo', 'cashapp', 'paypal', 'zelle', 'applepay']::text[]),
  add column preferred_payment text
    constraint profiles_preferred_payment_known
      check (preferred_payment is null or preferred_payment in ('cash', 'venmo', 'cashapp', 'paypal', 'zelle', 'applepay'));

comment on column public.profiles.preferred_payment is
  'The payment method the seller would rather be paid with. Visible to signed-in users.';

-- Handles (usernames, emails, phone numbers) for each payment app. Only the
-- owner can read them, plus a buyer whose offer the owner accepted.
create table public.payment_handles (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  method text not null
    constraint payment_handles_method_known
      check (method in ('venmo', 'cashapp', 'paypal', 'zelle', 'applepay')),
  handle text not null
    constraint payment_handles_handle_length check (char_length(btrim(handle)) between 1 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, method)
);

-- Existing Venmo usernames carry over.
insert into public.payment_handles (user_id, method, handle)
select id, 'venmo', venmo_username from public.profiles where venmo_username is not null
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Offers and their history.
-- ---------------------------------------------------------------------------

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  buyer_id uuid not null references auth.users (id) on delete cascade,
  seller_id uuid not null references auth.users (id) on delete cascade,
  -- The price on the table: the buyer's offer, or the seller's counter.
  amount_cents bigint not null check (amount_cents between 0 and 100000000),
  -- pending: waiting on the seller. countered: waiting on the buyer.
  status text not null default 'pending'
    check (status in ('pending', 'countered', 'accepted', 'declined', 'withdrawn', 'expired', 'cancelled', 'completed')),
  expires_at timestamptz not null default now() + interval '48 hours',
  extended boolean not null default false,
  accepted_at timestamptz,
  buyer_paid_at timestamptz,
  buyer_received_at timestamptz,
  seller_delivered_at timestamptz,
  seller_payment_received_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint offers_not_own_listing check (buyer_id <> seller_id)
);

-- One live offer per buyer per listing.
create unique index offers_one_open_per_buyer
  on public.offers (listing_id, buyer_id)
  where status in ('pending', 'countered', 'accepted');
create index offers_buyer_idx on public.offers (buyer_id, updated_at desc);
create index offers_seller_idx on public.offers (seller_id, updated_at desc);

create table public.offer_events (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  kind text not null
    check (kind in ('offered', 'countered', 'accepted', 'declined', 'withdrawn', 'extended', 'expired',
                    'cancelled', 'paid', 'received', 'delivered', 'payment_received', 'completed')),
  amount_cents bigint,
  message text not null default '' check (char_length(message) <= 500),
  -- clock_timestamp, not now(): several events in one call still sort in order.
  created_at timestamptz not null default clock_timestamp()
);
create index offer_events_offer_idx on public.offer_events (offer_id, created_at);

create trigger offers_set_updated_at
  before update on public.offers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Access: read-only for participants; writes only through the functions.
-- ---------------------------------------------------------------------------

alter table public.payment_handles enable row level security;
alter table public.offers enable row level security;
alter table public.offer_events enable row level security;

revoke all on table public.payment_handles from anon, authenticated;
revoke all on table public.offers from anon, authenticated;
revoke all on table public.offer_events from anon, authenticated;
grant select, insert, update, delete on table public.payment_handles to authenticated;
grant select on table public.offers to authenticated;
grant select on table public.offer_events to authenticated;

create policy "Users can view their offers"
  on public.offers for select to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id));

create policy "Users can view the history of their offers"
  on public.offer_events for select to authenticated
  using (exists (
    select 1 from public.offers o
    where o.id = offer_events.offer_id and (select auth.uid()) in (o.buyer_id, o.seller_id)
  ));

create policy "Users manage their own payment handles"
  on public.payment_handles for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Buyers can see a seller's handles once an offer is accepted"
  on public.payment_handles for select to authenticated
  using (exists (
    select 1 from public.offers o
    where o.seller_id = payment_handles.user_id
      and o.buyer_id = (select auth.uid())
      and o.status in ('accepted', 'completed')
  ));

-- ---------------------------------------------------------------------------
-- Functions. Each takes a row lock on the offer, checks whose turn it is, and
-- writes a history event.
-- ---------------------------------------------------------------------------

-- Marks open offers past their deadline as expired. Called by every function
-- that reads open offers, so state stays correct without a scheduled job.
create or replace function public.expire_stale_offers(target_listing uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  with expired as (
    update public.offers
       set status = 'expired'
     where status in ('pending', 'countered')
       and expires_at <= now()
       and (target_listing is null or listing_id = target_listing)
    returning id
  )
  insert into public.offer_events (offer_id, actor_id, kind)
  select id, null, 'expired' from expired;
end;
$$;

-- Locks and returns an offer the caller is part of.
create or replace function public.lock_offer(target uuid)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec public.offers;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to manage offers.' using errcode = '42501';
  end if;
  select * into rec from public.offers where id = target for update;
  if not found or (select auth.uid()) not in (rec.buyer_id, rec.seller_id) then
    raise exception 'That offer is no longer available.' using errcode = 'P0002';
  end if;
  if rec.status in ('pending', 'countered') and rec.expires_at <= now() then
    update public.offers set status = 'expired' where id = target returning * into rec;
    insert into public.offer_events (offer_id, kind) values (target, 'expired');
  end if;
  return rec;
end;
$$;

create or replace function public.make_offer(target_listing uuid, price_cents bigint, note text default '')
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  item public.listings;
  result public.offers;
begin
  if me is null then
    raise exception 'Sign in to make an offer.' using errcode = '42501';
  end if;
  if price_cents is null or price_cents < 0 or price_cents > 100000000 then
    raise exception 'Enter a price between $0 and $1,000,000.' using errcode = '22023';
  end if;
  select * into item from public.listings where id = target_listing for update;
  if not found or item.published_at is null then
    raise exception 'This listing is no longer available.' using errcode = 'P0002';
  end if;
  if item.user_id = me then
    raise exception 'You can''t make an offer on your own listing.' using errcode = '42501';
  end if;
  if item.status <> 'available' then
    raise exception 'This item is on hold or sold, so it isn''t taking offers.' using errcode = '22023';
  end if;

  perform public.expire_stale_offers(target_listing);
  if exists (
    select 1 from public.offers
     where listing_id = target_listing and buyer_id = me and status in ('pending', 'countered', 'accepted')
  ) then
    raise exception 'You already have an offer on this item.' using errcode = '23505';
  end if;

  insert into public.offers (listing_id, buyer_id, seller_id, amount_cents)
  values (target_listing, me, item.user_id, price_cents)
  returning * into result;
  insert into public.offer_events (offer_id, actor_id, kind, amount_cents, message)
  values (result.id, me, 'offered', price_cents, left(btrim(coalesce(note, '')), 500));
  return result;
end;
$$;

-- A new price from whoever's turn it is: the seller counters a pending offer,
-- or the buyer answers a counter with a new number.
create or replace function public.counter_offer(target uuid, price_cents bigint, note text default '')
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  rec public.offers := public.lock_offer(target);
begin
  if price_cents is null or price_cents < 0 or price_cents > 100000000 then
    raise exception 'Enter a price between $0 and $1,000,000.' using errcode = '22023';
  end if;
  if rec.status = 'pending' and me = rec.seller_id then
    update public.offers
       set amount_cents = price_cents, status = 'countered', expires_at = now() + interval '48 hours'
     where id = target returning * into rec;
  elsif rec.status = 'countered' and me = rec.buyer_id then
    update public.offers
       set amount_cents = price_cents, status = 'pending', expires_at = now() + interval '48 hours'
     where id = target returning * into rec;
  else
    raise exception 'It isn''t your turn to respond to this offer.' using errcode = '42501';
  end if;
  insert into public.offer_events (offer_id, actor_id, kind, amount_cents, message)
  values (target, me, 'countered', price_cents, left(btrim(coalesce(note, '')), 500));
  return rec;
end;
$$;

-- Accept the price on the table. Holds the listing and declines other offers on it.
create or replace function public.accept_offer(target uuid)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  rec public.offers := public.lock_offer(target);
  item public.listings;
begin
  if not ((rec.status = 'pending' and me = rec.seller_id) or (rec.status = 'countered' and me = rec.buyer_id)) then
    raise exception 'It isn''t your turn to respond to this offer.' using errcode = '42501';
  end if;
  select * into item from public.listings where id = rec.listing_id for update;
  if not found or item.status <> 'available' then
    raise exception 'This item is already on hold or sold.' using errcode = '22023';
  end if;

  update public.offers set status = 'accepted', accepted_at = now() where id = target returning * into rec;
  insert into public.offer_events (offer_id, actor_id, kind, amount_cents)
  values (target, me, 'accepted', rec.amount_cents);

  update public.listings set status = 'reserved' where id = rec.listing_id;

  with others as (
    update public.offers
       set status = 'declined'
     where listing_id = rec.listing_id and id <> target and status in ('pending', 'countered')
    returning id
  )
  insert into public.offer_events (offer_id, actor_id, kind, message)
  select id, rec.seller_id, 'declined', 'The seller accepted another offer, so this item is on hold.' from others;

  return rec;
end;
$$;

-- The seller turns down an open offer.
create or replace function public.decline_offer(target uuid, note text default '')
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  rec public.offers := public.lock_offer(target);
begin
  if me <> rec.seller_id or rec.status not in ('pending', 'countered') then
    raise exception 'This offer can''t be declined right now.' using errcode = '42501';
  end if;
  update public.offers set status = 'declined' where id = target returning * into rec;
  insert into public.offer_events (offer_id, actor_id, kind, message)
  values (target, me, 'declined', left(btrim(coalesce(note, '')), 500));
  return rec;
end;
$$;

-- The buyer gives up on an open offer.
create or replace function public.withdraw_offer(target uuid)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  rec public.offers := public.lock_offer(target);
begin
  if me <> rec.buyer_id or rec.status not in ('pending', 'countered') then
    raise exception 'This offer can''t be withdrawn right now.' using errcode = '42501';
  end if;
  update public.offers set status = 'withdrawn' where id = target returning * into rec;
  insert into public.offer_events (offer_id, actor_id, kind) values (target, me, 'withdrawn');
  return rec;
end;
$$;

-- The seller gives an open offer 24 more hours, once.
create or replace function public.extend_offer(target uuid)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  rec public.offers := public.lock_offer(target);
begin
  if me <> rec.seller_id or rec.status not in ('pending', 'countered') then
    raise exception 'Only open offers can be extended.' using errcode = '42501';
  end if;
  if rec.extended then
    raise exception 'This offer has already been extended.' using errcode = '22023';
  end if;
  update public.offers
     set expires_at = expires_at + interval '24 hours', extended = true
   where id = target returning * into rec;
  insert into public.offer_events (offer_id, actor_id, kind) values (target, me, 'extended');
  return rec;
end;
$$;

-- Either side calls off an accepted deal; the listing goes back on sale.
create or replace function public.cancel_offer(target uuid, note text default '')
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  rec public.offers := public.lock_offer(target);
begin
  if rec.status <> 'accepted' then
    raise exception 'Only an accepted offer can be called off.' using errcode = '22023';
  end if;
  update public.offers set status = 'cancelled' where id = target returning * into rec;
  insert into public.offer_events (offer_id, actor_id, kind, message)
  values (target, me, 'cancelled', left(btrim(coalesce(note, '')), 500));
  update public.listings set status = 'available' where id = rec.listing_id and status = 'reserved';
  return rec;
end;
$$;

-- Check off one step of an accepted deal. Buyer: paid, received.
-- Seller: delivered, payment_received. When all four are in, the sale completes.
create or replace function public.mark_offer_step(target uuid, step text)
returns public.offers
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  rec public.offers := public.lock_offer(target);
begin
  if rec.status <> 'accepted' then
    raise exception 'Only an accepted offer has steps to check off.' using errcode = '22023';
  end if;
  if step = 'paid' and me = rec.buyer_id then
    update public.offers set buyer_paid_at = coalesce(buyer_paid_at, now()) where id = target returning * into rec;
  elsif step = 'received' and me = rec.buyer_id then
    update public.offers set buyer_received_at = coalesce(buyer_received_at, now()) where id = target returning * into rec;
  elsif step = 'delivered' and me = rec.seller_id then
    update public.offers set seller_delivered_at = coalesce(seller_delivered_at, now()) where id = target returning * into rec;
  elsif step = 'payment_received' and me = rec.seller_id then
    update public.offers set seller_payment_received_at = coalesce(seller_payment_received_at, now()) where id = target returning * into rec;
  else
    raise exception 'That step isn''t yours to check off.' using errcode = '42501';
  end if;
  insert into public.offer_events (offer_id, actor_id, kind) values (target, me, step);

  if rec.buyer_paid_at is not null and rec.buyer_received_at is not null
     and rec.seller_delivered_at is not null and rec.seller_payment_received_at is not null then
    update public.offers set status = 'completed', completed_at = now() where id = target returning * into rec;
    insert into public.offer_events (offer_id, kind) values (target, 'completed');
    update public.listings set status = 'sold' where id = rec.listing_id;
  end if;
  return rec;
end;
$$;

-- Public counts for a listing page: open offers and saves.
create or replace function public.listing_activity(target_listing uuid)
returns table (offer_count integer, save_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*)::integer from public.offers o
      where o.listing_id = target_listing
        and (o.status = 'accepted' or (o.status in ('pending', 'countered') and o.expires_at > now()))),
    (select count(*)::integer from public.saved_items s where s.listing_id = target_listing)
  where exists (
    select 1 from public.listings l
     where l.id = target_listing and (l.published_at is not null or l.user_id = (select auth.uid()))
  );
$$;

-- Your offers, after expiring stale ones, so the inbox is always current.
create or replace function public.refresh_my_offers()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then return; end if;
  with expired as (
    update public.offers
       set status = 'expired'
     where status in ('pending', 'countered') and expires_at <= now()
       and (select auth.uid()) in (buyer_id, seller_id)
    returning id
  )
  insert into public.offer_events (offer_id, kind) select id, 'expired' from expired;
end;
$$;

revoke execute on function public.expire_stale_offers(uuid) from public, anon, authenticated;
revoke execute on function public.lock_offer(uuid) from public, anon, authenticated;
revoke execute on function public.make_offer(uuid, bigint, text) from public, anon;
revoke execute on function public.counter_offer(uuid, bigint, text) from public, anon;
revoke execute on function public.accept_offer(uuid) from public, anon;
revoke execute on function public.decline_offer(uuid, text) from public, anon;
revoke execute on function public.withdraw_offer(uuid) from public, anon;
revoke execute on function public.extend_offer(uuid) from public, anon;
revoke execute on function public.cancel_offer(uuid, text) from public, anon;
revoke execute on function public.mark_offer_step(uuid, text) from public, anon;
revoke execute on function public.listing_activity(uuid) from public, anon;
revoke execute on function public.refresh_my_offers() from public, anon;
grant execute on function public.make_offer(uuid, bigint, text) to authenticated;
grant execute on function public.counter_offer(uuid, bigint, text) to authenticated;
grant execute on function public.accept_offer(uuid) to authenticated;
grant execute on function public.decline_offer(uuid, text) to authenticated;
grant execute on function public.withdraw_offer(uuid) to authenticated;
grant execute on function public.extend_offer(uuid) to authenticated;
grant execute on function public.cancel_offer(uuid, text) to authenticated;
grant execute on function public.mark_offer_step(uuid, text) to authenticated;
grant execute on function public.listing_activity(uuid) to authenticated;
grant execute on function public.refresh_my_offers() to authenticated;
