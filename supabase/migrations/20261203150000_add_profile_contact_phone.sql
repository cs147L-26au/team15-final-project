-- Optional phone number a seller chooses to show buyers, so they can text or
-- call to arrange pickup. Like contact_email, it is a separate opt-in value that
-- every signed-in user can read on the seller's profile. The app asks sellers
-- for at least one contact method (email or phone) before they post.
--
-- Stored normalized: digits only, with a leading + and country code
-- (US numbers become +1XXXXXXXXXX), 8 to 16 characters including the +.

alter table public.profiles
  add column contact_phone text
    constraint profiles_contact_phone_format
      check (contact_phone is null or contact_phone ~ '^\+[0-9]{7,15}$');

comment on column public.profiles.contact_phone is
  'Optional phone number (E.164, e.g. +16505550123) the seller shares with buyers. Visible to signed-in users.';
