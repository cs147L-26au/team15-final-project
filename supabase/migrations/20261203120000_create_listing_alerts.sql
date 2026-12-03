-- Item alerts: "tell me when someone lists a chair."
--
-- A person saves keywords (listing_alerts) and the app registers the phone's
-- Expo push token (push_tokens). When a listing is published, a trigger finds
-- every alert whose keyword appears in the listing's name and sends one push
-- per matching person through Expo's push service, using pg_net so the HTTP
-- call happens after the listing's transaction commits and never blocks or
-- fails the post.
--
-- Matching is by word start, ignoring case and punctuation: "chair" matches
-- "Desk chair" and "Chairs (2)", but not "Armchair". "mini fridge" matches
-- "Mini-fridge, barely used".

create extension if not exists pg_net;

-- Lowercase, with every run of non-letters/digits turned into one space.
create or replace function public.normalize_alert_text(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select btrim(regexp_replace(lower(coalesce(value, '')), '[^[:alnum:]]+', ' ', 'g'));
$$;

create or replace function public.listing_alert_matches(listing_name text, keyword text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  -- Keywords are stored normalized, so they never contain LIKE wildcards.
  select keyword <> ''
    and (' ' || public.normalize_alert_text(listing_name) || ' ')
      like ('% ' || public.normalize_alert_text(keyword) || '%');
$$;

create table public.listing_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  keyword text not null
    constraint listing_alerts_keyword_format
      check (keyword ~ '^[[:alnum:]]+( [[:alnum:]]+)*$' and keyword = lower(keyword))
    constraint listing_alerts_keyword_length
      check (char_length(keyword) between 2 and 40),
  created_at timestamptz not null default now(),
  constraint listing_alerts_user_keyword_key unique (user_id, keyword)
);

alter table public.listing_alerts enable row level security;

revoke all on table public.listing_alerts from anon, authenticated;
grant select, insert, delete on table public.listing_alerts to authenticated;

create policy "Users can view their own alerts"
  on public.listing_alerts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can add their own alerts"
  on public.listing_alerts for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their own alerts"
  on public.listing_alerts for delete to authenticated
  using ((select auth.uid()) = user_id);

-- A row-level BEFORE trigger sees rows added earlier in the same statement,
-- so the cap holds even for a multi-row insert (an RLS check would not).
create or replace function public.limit_listing_alerts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.listing_alerts where user_id = new.user_id) >= 20 then
    raise exception 'You can have up to 20 alerts. Remove one to add another.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_listing_alerts() from public, anon, authenticated;

create trigger listing_alerts_limit
  before insert on public.listing_alerts
  for each row
  execute function public.limit_listing_alerts();

comment on table public.listing_alerts is
  'Keywords a person wants a push notification for when a matching listing is posted.';

-- One row per phone. A token moves to whoever signed in on that phone last.
create table public.push_tokens (
  token text primary key
    constraint push_tokens_format check (token ~ '^Expo(nent)?PushToken\[[^]]+\]$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  platform text not null constraint push_tokens_platform check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);

create index push_tokens_user_id_idx on public.push_tokens (user_id);

-- No direct client access: the functions below are the only way in, so one
-- person can never read another's tokens.
alter table public.push_tokens enable row level security;
revoke all on table public.push_tokens from anon, authenticated;

comment on table public.push_tokens is
  'Expo push tokens for signed-in phones. Managed only through register_push_token/unregister_push_token.';

create or replace function public.register_push_token(push_token text, device_platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to turn on notifications.' using errcode = '42501';
  end if;

  insert into public.push_tokens (token, user_id, platform, updated_at)
  values (push_token, (select auth.uid()), device_platform, now())
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        updated_at = excluded.updated_at;
end;
$$;

create or replace function public.unregister_push_token(push_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens
  where token = push_token and user_id = (select auth.uid());
$$;

revoke execute on function public.register_push_token(text, text) from public, anon;
revoke execute on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;

-- "$25", "$12.50", or "Free".
create or replace function public.format_listing_price(price_cents bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when price_cents = 0 then 'Free'
    when price_cents % 100 = 0 then '$' || (price_cents / 100)::text
    else '$' || to_char(price_cents / 100.0, 'FM999999990.00')
  end;
$$;

create or replace function public.notify_listing_alerts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  messages jsonb;
begin
  -- Only the moment a listing goes live, and only if it's still for sale.
  if tg_op = 'UPDATE' and old.published_at is not null then
    return new;
  end if;
  if new.published_at is null or new.status <> 'available' then
    return new;
  end if;

  begin
    -- Expo accepts up to 100 messages per request.
    for messages in
      with matches as (
        -- One notification per person, naming their most specific keyword.
        select distinct on (a.user_id) a.user_id, a.keyword
        from public.listing_alerts a
        where a.user_id <> new.user_id
          and public.listing_alert_matches(new.name, a.keyword)
        order by a.user_id, char_length(a.keyword) desc
      ),
      outgoing as (
        select
          jsonb_build_object(
            'to', t.token,
            'title', 'New listing: ' || new.name,
            'body', public.format_listing_price(new.price_cents)
              || ' · Matches your “' || m.keyword || '” alert',
            'sound', 'default',
            'data', jsonb_build_object('type', 'listing_alert', 'listingId', new.id)
          ) as message,
          row_number() over (order by t.token) as n
        from matches m
        join public.push_tokens t on t.user_id = m.user_id
      )
      select jsonb_agg(message)
      from outgoing
      group by (n - 1) / 100
    loop
      perform net.http_post(
        url := 'https://exp.host/--/api/v2/push/send',
        body := messages,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Accept', 'application/json'
        )
      );
    end loop;
  exception when others then
    -- Notifications are a bonus; posting the listing must always succeed.
    raise warning 'listing alerts for % not sent: %', new.id, sqlerrm;
  end;

  return new;
end;
$$;

revoke execute on function public.notify_listing_alerts() from public, anon, authenticated;

create trigger listings_notify_alerts
  after insert or update of published_at on public.listings
  for each row
  execute function public.notify_listing_alerts();

-- In-app alerts: where push isn't available (Expo Go, simulators), the open
-- app hears about new listings over Realtime and matches them itself. Realtime
-- still applies RLS, so people only receive listings they could already read.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'listings'
    )
  then
    alter publication supabase_realtime add table public.listings;
  end if;
end;
$$;
