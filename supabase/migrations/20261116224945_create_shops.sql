create table public.shops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  created_at timestamptz not null default now()
);

create index shops_user_id_created_at_idx
  on public.shops (user_id, created_at desc);

alter table public.shops enable row level security;

revoke all on table public.shops from anon, authenticated;
grant select, insert on table public.shops to authenticated;

create policy "Users can view their own shops"
  on public.shops
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own shops"
  on public.shops
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

comment on table public.shops is
  'Shops owned by authenticated Selli users.';
