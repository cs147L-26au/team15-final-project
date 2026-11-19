-- Optional payment info sellers can show buyers. Selli does not process
-- payments; this only tells buyers how a seller accepts money at pickup.
-- Profiles are readable by every signed-in user, so store only what is safe to
-- show publicly: which methods are accepted and a Venmo username. Zelle needs a
-- phone number or email, so sellers share that in person instead.

alter table public.profiles
  add column payment_methods text[] not null default '{}'
    constraint profiles_payment_methods_known
      check (payment_methods <@ array['cash', 'venmo', 'zelle']::text[]),
  add column venmo_username text
    constraint profiles_venmo_username_format
      check (venmo_username is null or venmo_username ~ '^[A-Za-z0-9_-]{5,30}$');

comment on column public.profiles.payment_methods is
  'Payment methods the seller accepts at pickup (cash, venmo, zelle). Visible to signed-in users.';
comment on column public.profiles.venmo_username is
  'Optional Venmo username without the leading @. Visible to signed-in users.';
