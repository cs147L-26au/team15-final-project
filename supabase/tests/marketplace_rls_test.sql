begin;
select plan(27);

select is(
  (
    select count(*)::integer
    from pg_class
    where relnamespace = 'public'::regnamespace
      and relname in (
        'profiles', 'courses', 'tags', 'pickup_locations', 'listings',
        'listing_tags', 'saved_items', 'cart_items', 'listing_images'
      )
      and relkind = 'r'
  ),
  9,
  'all marketplace tables exist'
);

select is(
  (
    select count(*)::integer
    from pg_class
    where relnamespace = 'public'::regnamespace
      and relname in (
        'profiles', 'courses', 'tags', 'pickup_locations', 'listings',
        'listing_tags', 'saved_items', 'cart_items', 'listing_images'
      )
      and relrowsecurity
  ),
  9,
  'RLS is enabled on every marketplace table'
);

select ok(
  not has_table_privilege('anon', 'public.profiles', 'select')
    and not has_table_privilege('anon', 'public.courses', 'select')
    and not has_table_privilege('anon', 'public.tags', 'select')
    and not has_table_privilege('anon', 'public.pickup_locations', 'select')
    and not has_table_privilege('anon', 'public.listings', 'select')
    and not has_table_privilege('anon', 'public.listing_tags', 'select')
    and not has_table_privilege('anon', 'public.saved_items', 'select')
    and not has_table_privilege('anon', 'public.cart_items', 'select')
    and not has_table_privilege('anon', 'public.listing_images', 'select'),
  'signed-out users cannot query marketplace tables'
);

select ok(
  has_table_privilege('authenticated', 'public.courses', 'select')
    and has_table_privilege('authenticated', 'public.tags', 'select')
    and not has_table_privilege('authenticated', 'public.courses', 'insert')
    and not has_table_privilege('authenticated', 'public.tags', 'insert'),
  'course and tag catalogs are read-only to app users'
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'authenticated', 'authenticated', 'market-owner-one@example.com', '', now(),
    '{}', '{}', now(), now()
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'authenticated', 'authenticated', 'market-owner-two@example.com', '', now(),
    '{}', '{}', now(), now()
  );

insert into public.pickup_locations (id, user_id, label, address, is_public)
values
  (
    '21000000-0000-0000-0000-000000000001',
    '22222222-2222-2222-2222-222222222222',
    'Hidden owner two location',
    'Hidden address',
    false
  ),
  (
    '21000000-0000-0000-0000-000000000002',
    '22222222-2222-2222-2222-222222222222',
    'Published owner two location',
    'Published address',
    true
  );

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claim.role = 'authenticated';

select lives_ok(
  $$insert into public.profiles (id, display_name)
    values ('11111111-1111-1111-1111-111111111111', 'Owner One')$$,
  'a user can create their own profile'
);

select throws_ok(
  $$insert into public.profiles (id, display_name)
    values ('22222222-2222-2222-2222-222222222222', 'Spoofed profile')$$,
  '42501',
  null,
  'a user cannot create another user profile'
);

select lives_ok(
  $$insert into public.pickup_locations (id, user_id, label, address)
    values (
      '11000000-0000-0000-0000-000000000001',
      '11111111-1111-1111-1111-111111111111',
      'Owner one location',
      'Owner one address'
    )$$,
  'a user can create their own pickup location'
);

select is_empty(
  $$select id from public.pickup_locations
    where id = '21000000-0000-0000-0000-000000000001'$$,
  'another user unpublished pickup location is hidden'
);

select lives_ok(
  $$insert into public.shops (id, user_id, name, pickup_location_id)
    values (
      '11000000-0000-0000-0000-000000000010',
      '11111111-1111-1111-1111-111111111111',
      'Owner one shop',
      '11000000-0000-0000-0000-000000000001'
    )$$,
  'a user can create a shop with their own pickup location'
);

select throws_ok(
  $$insert into public.shops (id, user_id, name, pickup_location_id)
    values (
      '11000000-0000-0000-0000-000000000011',
      '11111111-1111-1111-1111-111111111111',
      'Wrong location shop',
      '21000000-0000-0000-0000-000000000001'
    )$$,
  '42501',
  null,
  'a user cannot attach another user pickup location to a shop'
);

select throws_ok(
  $$insert into public.shops (id, user_id, name)
    values (
      '11000000-0000-0000-0000-000000000012',
      '22222222-2222-2222-2222-222222222222',
      'Spoofed owner shop'
    )$$,
  '42501',
  null,
  'a user cannot create a shop for another owner'
);

reset role;

insert into public.shops (id, user_id, name, pickup_location_id, is_published)
values
  (
    '22000000-0000-0000-0000-000000000010',
    '22222222-2222-2222-2222-222222222222',
    'Published owner two shop',
    '21000000-0000-0000-0000-000000000002',
    true
  ),
  (
    '22000000-0000-0000-0000-000000000011',
    '22222222-2222-2222-2222-222222222222',
    'Private owner two shop',
    null,
    false
  );

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claim.role = 'authenticated';

select results_eq(
  $$select id from public.shops
    where user_id = '22222222-2222-2222-2222-222222222222'
    order by id$$,
  array['22000000-0000-0000-0000-000000000010'::uuid],
  'users see another owner published shop but not their private shop'
);

select lives_ok(
  $$insert into public.listings (
      id, user_id, shop_id, pickup_location_id, name, price_cents, condition
    ) values (
      '11000000-0000-0000-0000-000000000020',
      '11111111-1111-1111-1111-111111111111',
      '11000000-0000-0000-0000-000000000010',
      '11000000-0000-0000-0000-000000000001',
      'Owner one listing', 1500, 'like_new'
    )$$,
  'a user can create a listing in their own shop and location'
);

select throws_ok(
  $$insert into public.listings (
      id, user_id, shop_id, name, condition
    ) values (
      '11000000-0000-0000-0000-000000000021',
      '11111111-1111-1111-1111-111111111111',
      '22000000-0000-0000-0000-000000000010',
      'Wrong shop listing', 'good'
    )$$,
  '42501',
  null,
  'a user cannot attach a listing to another user shop'
);

reset role;

insert into public.listings (
  id, user_id, shop_id, pickup_location_id, name, condition, status, published_at
)
values
  (
    '22000000-0000-0000-0000-000000000020',
    '22222222-2222-2222-2222-222222222222',
    '22000000-0000-0000-0000-000000000010',
    '21000000-0000-0000-0000-000000000002',
    'Published owner two listing', 'good', 'available', now()
  ),
  (
    '22000000-0000-0000-0000-000000000021',
    '22222222-2222-2222-2222-222222222222',
    null, null, 'Draft owner two listing', 'fair', 'available', null
  ),
  (
    '22000000-0000-0000-0000-000000000022',
    '22222222-2222-2222-2222-222222222222',
    null, null, 'Sold owner two listing', 'good', 'sold', now()
  );

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claim.role = 'authenticated';

select results_eq(
  $$select id from public.listings
    where user_id = '22222222-2222-2222-2222-222222222222'
    order by id$$,
  array[
    '22000000-0000-0000-0000-000000000020'::uuid,
    '22000000-0000-0000-0000-000000000022'::uuid
  ],
  'users see published listings but not another owner draft'
);

select lives_ok(
  $$update public.listings
    set name = 'Updated owner one listing', published_at = now()
    where id = '11000000-0000-0000-0000-000000000020'$$,
  'a user can update their own listing'
);

select is_empty(
  $$update public.listings set name = 'Unauthorized update'
    where id = '22000000-0000-0000-0000-000000000020'
    returning id$$,
  'a user cannot update another owner published listing'
);

select lives_ok(
  $$insert into public.saved_items (user_id, listing_id)
    values (
      '11111111-1111-1111-1111-111111111111',
      '22000000-0000-0000-0000-000000000020'
    )$$,
  'a user can save a published listing'
);

select throws_ok(
  $$insert into public.saved_items (user_id, listing_id)
    values (
      '11111111-1111-1111-1111-111111111111',
      '22000000-0000-0000-0000-000000000021'
    )$$,
  '42501',
  null,
  'a user cannot save another owner draft listing'
);

select lives_ok(
  $$insert into public.cart_items (user_id, listing_id)
    values (
      '11111111-1111-1111-1111-111111111111',
      '22000000-0000-0000-0000-000000000020'
    )$$,
  'a user can add an available published listing to their cart'
);

select throws_ok(
  $$insert into public.cart_items (user_id, listing_id)
    values (
      '11111111-1111-1111-1111-111111111111',
      '22000000-0000-0000-0000-000000000022'
    )$$,
  '42501',
  null,
  'a user cannot add a sold listing to their cart'
);

reset role;

insert into public.saved_items (user_id, listing_id)
values (
  '22222222-2222-2222-2222-222222222222',
  '11000000-0000-0000-0000-000000000020'
);
insert into public.cart_items (user_id, listing_id)
values (
  '22222222-2222-2222-2222-222222222222',
  '11000000-0000-0000-0000-000000000020'
);

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claim.role = 'authenticated';

select results_eq(
  $$select count(*)::bigint from public.saved_items$$,
  array[1::bigint],
  'saved items are private to the current user'
);

select lives_ok(
  $$insert into public.listing_tags (listing_id, tag_id)
    select '11000000-0000-0000-0000-000000000020', id
    from public.tags where name = 'Furniture'$$,
  'a user can tag their own listing'
);

select throws_ok(
  $$insert into public.listing_tags (listing_id, tag_id)
    select '22000000-0000-0000-0000-000000000020', id
    from public.tags where name = 'Furniture'$$,
  '42501',
  null,
  'a user cannot tag another owner listing'
);

select lives_ok(
  $$insert into public.listing_images (listing_id, storage_path, position)
    values (
      '11000000-0000-0000-0000-000000000020',
      '11111111-1111-1111-1111-111111111111/listings/11000000-0000-0000-0000-000000000020/photo.jpg',
      0
    )$$,
  'a user can add image metadata to their own listing'
);

select throws_ok(
  $$insert into public.listing_images (listing_id, storage_path, position)
    values (
      '22000000-0000-0000-0000-000000000020',
      '11111111-1111-1111-1111-111111111111/listings/22000000-0000-0000-0000-000000000020/photo.jpg',
      0
    )$$,
  '42501',
  null,
  'a user cannot add image metadata to another owner listing'
);

select results_eq(
  $$select count(*)::bigint from pg_policies
    where (schemaname = 'public' and tablename = 'listing_images')
       or (schemaname = 'storage' and tablename = 'objects'
           and policyname like '%marketplace media%')$$,
  array[8::bigint],
  'listing image metadata and Storage each have four RLS policies'
);

select * from finish();
rollback;
