-- Core marketplace schema for the authenticated Selli experience.
-- Guest Preview continues to use local mock data and never queries these tables.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (char_length(btrim(code)) between 2 and 24),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now()
);

insert into public.tags (name)
values
  ('Moving sale'),
  ('Furniture'),
  ('Clothing'),
  ('Electronics'),
  ('Books'),
  ('Appliances'),
  ('Services'),
  ('Kitchenware'),
  ('Decor'),
  ('Free');

create table public.pickup_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 80),
  address text not null check (char_length(btrim(address)) between 1 and 240),
  instructions text not null default '' check (char_length(instructions) <= 500),
  latitude numeric(9, 6) check (latitude between -90 and 90),
  longitude numeric(9, 6) check (longitude between -180 and 180),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.shops
  add column updated_at timestamptz not null default now(),
  add column is_published boolean not null default false,
  add column cover_image_path text,
  add column moving_out_date date,
  add column pickup_location_id uuid references public.pickup_locations (id) on delete set null;

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  shop_id uuid references public.shops (id) on delete set null,
  pickup_location_id uuid references public.pickup_locations (id) on delete set null,
  course_id uuid references public.courses (id) on delete set null,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  price_cents bigint not null default 0 check (price_cents between 0 and 100000000),
  condition text not null check (condition in ('new', 'like_new', 'good', 'fair')),
  status text not null default 'available'
    check (status in ('available', 'reserved', 'sold')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.listing_tags (
  listing_id uuid not null references public.listings (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (listing_id, tag_id)
);

create table public.saved_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table public.cart_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create index pickup_locations_user_id_idx
  on public.pickup_locations (user_id);
create index shops_pickup_location_id_idx
  on public.shops (pickup_location_id)
  where pickup_location_id is not null;
create index shops_published_created_at_idx
  on public.shops (created_at desc)
  where is_published;
create index listings_user_id_created_at_idx
  on public.listings (user_id, created_at desc);
create index listings_shop_id_idx
  on public.listings (shop_id)
  where shop_id is not null;
create index listings_pickup_location_id_idx
  on public.listings (pickup_location_id)
  where pickup_location_id is not null;
create index listings_course_id_idx
  on public.listings (course_id)
  where course_id is not null;
create index listings_published_created_at_idx
  on public.listings (created_at desc)
  where published_at is not null;
create index listing_tags_tag_id_idx
  on public.listing_tags (tag_id, listing_id);
create index saved_items_listing_id_idx
  on public.saved_items (listing_id);
create index cart_items_listing_id_idx
  on public.cart_items (listing_id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger pickup_locations_set_updated_at
  before update on public.pickup_locations
  for each row execute function public.set_updated_at();
create trigger shops_set_updated_at
  before update on public.shops
  for each row execute function public.set_updated_at();
create trigger listings_set_updated_at
  before update on public.listings
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.tags enable row level security;
alter table public.pickup_locations enable row level security;
alter table public.listings enable row level security;
alter table public.listing_tags enable row level security;
alter table public.saved_items enable row level security;
alter table public.cart_items enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.courses from anon, authenticated;
revoke all on table public.tags from anon, authenticated;
revoke all on table public.pickup_locations from anon, authenticated;
revoke all on table public.listings from anon, authenticated;
revoke all on table public.listing_tags from anon, authenticated;
revoke all on table public.saved_items from anon, authenticated;
revoke all on table public.cart_items from anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select on table public.courses, public.tags to authenticated;
grant select, insert, update, delete on table public.pickup_locations to authenticated;
grant select, insert, update, delete on table public.listings to authenticated;
grant select, insert, delete on table public.listing_tags to authenticated;
grant select, insert, delete on table public.saved_items, public.cart_items to authenticated;

revoke all on table public.shops from anon, authenticated;
grant select, insert, update, delete on table public.shops to authenticated;

create policy "Authenticated users can view seller profiles"
  on public.profiles for select to authenticated
  using (true);
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Authenticated users can view courses"
  on public.courses for select to authenticated
  using (true);
create policy "Authenticated users can view tags"
  on public.tags for select to authenticated
  using (true);

create policy "Users can view relevant pickup locations"
  on public.pickup_locations for select to authenticated
  using ((select auth.uid()) = user_id or is_public);
create policy "Users can create their own pickup locations"
  on public.pickup_locations for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own pickup locations"
  on public.pickup_locations for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their own pickup locations"
  on public.pickup_locations for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy "Users can view their own shops" on public.shops;
drop policy "Users can create their own shops" on public.shops;

create policy "Users can view owned or published shops"
  on public.shops for select to authenticated
  using ((select auth.uid()) = user_id or is_published);
create policy "Users can create their own shops"
  on public.shops for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      pickup_location_id is null
      or exists (
        select 1 from public.pickup_locations
        where pickup_locations.id = shops.pickup_location_id
          and pickup_locations.user_id = (select auth.uid())
      )
    )
  );
create policy "Users can update their own shops"
  on public.shops for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      pickup_location_id is null
      or exists (
        select 1 from public.pickup_locations
        where pickup_locations.id = shops.pickup_location_id
          and pickup_locations.user_id = (select auth.uid())
      )
    )
  );
create policy "Users can delete their own shops"
  on public.shops for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view owned or published listings"
  on public.listings for select to authenticated
  using ((select auth.uid()) = user_id or published_at is not null);
create policy "Users can create their own listings"
  on public.listings for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      shop_id is null
      or exists (
        select 1 from public.shops
        where shops.id = listings.shop_id
          and shops.user_id = (select auth.uid())
      )
    )
    and (
      pickup_location_id is null
      or exists (
        select 1 from public.pickup_locations
        where pickup_locations.id = listings.pickup_location_id
          and pickup_locations.user_id = (select auth.uid())
      )
    )
  );
create policy "Users can update their own listings"
  on public.listings for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      shop_id is null
      or exists (
        select 1 from public.shops
        where shops.id = listings.shop_id
          and shops.user_id = (select auth.uid())
      )
    )
    and (
      pickup_location_id is null
      or exists (
        select 1 from public.pickup_locations
        where pickup_locations.id = listings.pickup_location_id
          and pickup_locations.user_id = (select auth.uid())
      )
    )
  );
create policy "Users can delete their own listings"
  on public.listings for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view tags on visible listings"
  on public.listing_tags for select to authenticated
  using (
    exists (
      select 1 from public.listings
      where listings.id = listing_tags.listing_id
    )
  );
create policy "Owners can tag their listings"
  on public.listing_tags for insert to authenticated
  with check (
    exists (
      select 1 from public.listings
      where listings.id = listing_tags.listing_id
        and listings.user_id = (select auth.uid())
    )
  );
create policy "Owners can remove tags from their listings"
  on public.listing_tags for delete to authenticated
  using (
    exists (
      select 1 from public.listings
      where listings.id = listing_tags.listing_id
        and listings.user_id = (select auth.uid())
    )
  );

create policy "Users can view their own saved items"
  on public.saved_items for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can save visible listings"
  on public.saved_items for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.listings
      where listings.id = saved_items.listing_id
        and listings.published_at is not null
    )
  );
create policy "Users can remove their own saved items"
  on public.saved_items for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can view their own cart"
  on public.cart_items for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can add available listings to their cart"
  on public.cart_items for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.listings
      where listings.id = cart_items.listing_id
        and listings.published_at is not null
        and listings.status = 'available'
    )
  );
create policy "Users can remove their own cart items"
  on public.cart_items for delete to authenticated
  using ((select auth.uid()) = user_id);

comment on table public.profiles is 'Public-safe Selli seller profiles; email remains in auth.users.';
comment on table public.courses is 'Course catalog referenced by marketplace listings.';
comment on table public.tags is 'Reusable marketplace listing tags.';
comment on table public.pickup_locations is 'User-owned pickup locations exposed only through published content.';
comment on table public.listings is 'User-owned marketplace listings, optionally grouped into a shop.';
comment on table public.saved_items is 'Private per-user saved listing relationships.';
comment on table public.cart_items is 'Private per-user cart listing relationships; no payment state.';
