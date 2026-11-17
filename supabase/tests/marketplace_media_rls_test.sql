begin;
select plan(10);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated',
   'media-owner@example.com', '', now(), '{}', '{}', now(), now()),
  ('44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated',
   'media-buyer@example.com', '', now(), '{}', '{}', now(), now());

insert into public.shops (id, user_id, name) values
  ('33000000-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'A normal shop name'),
  ('44000000-0000-0000-0000-000000000001', '44444444-4444-4444-4444-444444444444', 'Another seller shop');
insert into public.listings (id, user_id, name, condition) values
  ('33000000-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'A normal listing name', 'good');

set local role authenticated;
set local request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
set local request.jwt.claim.role = 'authenticated';

select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values (
    'marketplace-media',
    '33333333-3333-3333-3333-333333333333/shops/33000000-0000-0000-0000-000000000001/cover.jpg',
    '33333333-3333-3333-3333-333333333333')$$,
  'a shop owner can upload a cover when the shop name is not a Storage path'
);
select lives_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values (
    'marketplace-media',
    '33333333-3333-3333-3333-333333333333/listings/33000000-0000-0000-0000-000000000002/photo.jpg',
    '33333333-3333-3333-3333-333333333333')$$,
  'a listing owner can upload an image when the item name is not a Storage path'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values (
    'marketplace-media',
    '33333333-3333-3333-3333-333333333333/shops/44000000-0000-0000-0000-000000000001/spoof.jpg',
    '33333333-3333-3333-3333-333333333333')$$,
  '42501', null, 'a seller cannot upload into another seller shop'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values (
    'marketplace-media',
    '44444444-4444-4444-4444-444444444444/shops/33000000-0000-0000-0000-000000000001/spoof.jpg',
    '33333333-3333-3333-3333-333333333333')$$,
  '42501', null, 'a seller cannot use another user top-level folder'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name, owner_id) values (
    'marketplace-media',
    '33333333-3333-3333-3333-333333333333/shops/00000000-0000-0000-0000-000000000000/missing.jpg',
    '33333333-3333-3333-3333-333333333333')$$,
  '42501', null, 'a cover upload requires a real owned shop'
);

set local request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select is_empty(
  $$select name from storage.objects where name like '33333333-3333-3333-3333-333333333333/%'$$,
  'another user cannot read unpublished shop or listing images'
);

reset role;
update public.shops set is_published = true where id = '33000000-0000-0000-0000-000000000001';
update public.listings set published_at = now() where id = '33000000-0000-0000-0000-000000000002';
set local role authenticated;

select is(
  (select count(*)::integer from storage.objects where name like '%/shops/33000000-0000-0000-0000-000000000001/%'),
  1, 'a buyer can read cover media for a published shop'
);
select is(
  (select count(*)::integer from storage.objects where name like '%/listings/33000000-0000-0000-0000-000000000002/%'),
  1, 'a buyer can read media for a published listing'
);
select is_empty(
  $$delete from storage.objects where name like '33333333-3333-3333-3333-333333333333/%' returning name$$,
  'a buyer cannot delete seller media even when it is published'
);

set local role anon;
set local request.jwt.claim.sub = '';
select is_empty(
  $$select name from storage.objects where name like '33333333-3333-3333-3333-333333333333/%'$$,
  'guest preview has no direct access to private marketplace Storage'
);

select * from finish();
rollback;
