-- Named collections of saved listings ("Dorm ideas", "Gifts", ...).
-- A collection only holds listings the user has saved: collection_items points
-- at saved_items, so unsaving a listing removes it from every collection, and
-- deleting a listing removes it from saved items and collections alike.
-- Collections are private to their owner.

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null
    constraint collections_name_length check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Lets collection_items prove a collection and a saved item share an owner.
  constraint collections_id_user_key unique (id, user_id)
);

-- One "Dorm ideas" per person, ignoring case and surrounding spaces.
create unique index collections_user_name_key
  on public.collections (user_id, lower(btrim(name)));

create table public.collection_items (
  collection_id uuid not null,
  user_id uuid not null default auth.uid(),
  listing_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (collection_id, listing_id),
  constraint collection_items_collection_fkey
    foreign key (collection_id, user_id)
    references public.collections (id, user_id) on delete cascade,
  constraint collection_items_saved_item_fkey
    foreign key (user_id, listing_id)
    references public.saved_items (user_id, listing_id) on delete cascade
);

create index collection_items_saved_item_idx
  on public.collection_items (user_id, listing_id);

create trigger collections_set_updated_at
  before update on public.collections
  for each row execute function public.set_updated_at();

alter table public.collections enable row level security;
alter table public.collection_items enable row level security;

revoke all on table public.collections from anon, authenticated;
revoke all on table public.collection_items from anon, authenticated;
grant select, insert, update, delete on table public.collections to authenticated;
grant select, insert, delete on table public.collection_items to authenticated;

create policy "Users can view their own collections"
  on public.collections for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own collections"
  on public.collections for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can rename their own collections"
  on public.collections for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their own collections"
  on public.collections for delete to authenticated
  using ((select auth.uid()) = user_id);

-- The foreign keys already require the collection and the saved item to
-- belong to user_id, so checking user_id here covers both.
create policy "Users can view their own collection items"
  on public.collection_items for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can add saved listings to their collections"
  on public.collection_items for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can remove items from their collections"
  on public.collection_items for delete to authenticated
  using ((select auth.uid()) = user_id);

comment on table public.collections is 'Private, user-named groups of saved listings.';
comment on table public.collection_items is 'Saved listings placed in a collection; removed when the listing is unsaved.';
