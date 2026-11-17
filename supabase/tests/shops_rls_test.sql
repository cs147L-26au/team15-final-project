begin;
select plan(9);

select ok(
  not has_table_privilege('anon', 'public.shops', 'select,insert,update,delete'),
  'signed-out users have no shop privileges'
);
select ok(
  has_table_privilege('authenticated', 'public.shops', 'select')
    and has_table_privilege('authenticated', 'public.shops', 'insert')
    and has_table_privilege('authenticated', 'public.shops', 'update')
    and has_table_privilege('authenticated', 'public.shops', 'delete'),
  'signed-in users have shop CRUD privileges constrained by RLS'
);
select ok(
  has_table_privilege('authenticated', 'public.shops', 'update')
    and has_table_privilege('authenticated', 'public.shops', 'delete'),
  'signed-in users can update and delete shops through ownership policies'
);
select results_eq(
  $$select count(*)::bigint from pg_policies where schemaname = 'public' and tablename = 'shops'$$,
  array[4::bigint],
  'shops has select, insert, update, and delete policies'
);

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'authenticated',
    'authenticated',
    'owner-one@example.com',
    '',
    now(),
    '{}',
    '{}',
    now(),
    now()
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'authenticated',
    'authenticated',
    'owner-two@example.com',
    '',
    now(),
    '{}',
    '{}',
    now(),
    now()
  );

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claim.role = 'authenticated';

select lives_ok(
  $$insert into public.shops (id, user_id, name) values (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    'Owner One Shop'
  )$$,
  'a user can create their own shop'
);
select throws_ok(
  $$insert into public.shops (id, user_id, name) values (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '22222222-2222-2222-2222-222222222222',
    'Spoofed Shop'
  )$$,
  '42501',
  null,
  'a user cannot create a shop for another owner'
);

reset role;
insert into public.shops (id, user_id, name)
values (
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  '22222222-2222-2222-2222-222222222222',
  'Owner Two Shop'
);

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set local request.jwt.claim.role = 'authenticated';

select results_eq(
  $$select id from public.shops order by id$$,
  array['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid],
  'a user sees only their own shops'
);
select is_empty(
  $$select id from public.shops where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'$$,
  'another user shop is hidden'
);
select results_eq(
  $$select description from public.shops where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'$$,
  array[''::text],
  'shop description defaults to an empty string'
);

select * from finish();
rollback;
