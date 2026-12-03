begin;
select plan(16);

-- Matching: word start, any case, punctuation ignored.
select ok(public.listing_alert_matches('Desk chair', 'chair'), 'matches a word in the name');
select ok(public.listing_alert_matches('CHAIRS (2)', 'chair'), 'matches plurals and ignores case');
select ok(public.listing_alert_matches('Mini-fridge, barely used', 'mini fridge'), 'matches phrases across punctuation');
select ok(not public.listing_alert_matches('Armchair', 'chair'), 'does not match the middle of a word');
select ok(not public.listing_alert_matches('Desk lamp', 'chair'), 'does not match other items');

select is(public.format_listing_price(0), 'Free', 'free listings read Free');
select is(public.format_listing_price(2500), '$25', 'whole dollars drop the cents');
select is(public.format_listing_price(1250), '$12.50', 'cents keep two digits');

select ok(
  not has_table_privilege('anon', 'public.listing_alerts', 'select')
    and not has_table_privilege('authenticated', 'public.push_tokens', 'select')
    and not has_table_privilege('authenticated', 'public.push_tokens', 'insert'),
  'push tokens are closed to the app and alerts to signed-out users'
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'authenticated', 'authenticated', 'alerts-one@example.com', '', now(),
    '{}', '{}', now(), now()
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'authenticated', 'authenticated', 'alerts-two@example.com', '', now(),
    '{}', '{}', now(), now()
  );

insert into public.listing_alerts (user_id, keyword)
values ('22222222-2222-2222-2222-222222222222', 'monitor');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claim.role = 'authenticated';

select lives_ok(
  $$insert into public.listing_alerts (keyword) values ('chair')$$,
  'a user can add an alert'
);

select throws_ok(
  $$insert into public.listing_alerts (keyword) values ('Chair!')$$,
  '23514',
  null,
  'keywords must be stored normalized'
);

select is(
  (select count(*)::integer from public.listing_alerts),
  1,
  'a user sees only their own alerts'
);

select throws_ok(
  $$insert into public.listing_alerts (keyword)
    select 'item ' || n from generate_series(1, 20) n$$,
  'P0001',
  'You can have up to 20 alerts. Remove one to add another.',
  'a user can keep at most 20 alerts'
);

select lives_ok(
  $$select public.register_push_token('ExponentPushToken[abc123]', 'ios')$$,
  'a user can register their phone'
);

select lives_ok(
  $$insert into public.listings (user_id, name, price_cents, condition, published_at)
    values ('11111111-1111-1111-1111-111111111111', 'Dell monitor', 4000, 'good', now())$$,
  'publishing a listing that matches alerts still succeeds'
);

reset role;

select is(
  (select user_id::text from public.push_tokens where token = 'ExponentPushToken[abc123]'),
  '11111111-1111-1111-1111-111111111111',
  'the token belongs to whoever registered it'
);

select * from finish();
rollback;
