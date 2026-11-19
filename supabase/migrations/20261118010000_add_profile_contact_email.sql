-- Optional email a seller chooses to show buyers so they can arrange pickup.
-- Account emails stay private in auth.users; this is a separate, opt-in value
-- that every signed-in user can read on the seller's profile.

alter table public.profiles
  add column contact_email text
    constraint profiles_contact_email_format
      check (
        contact_email is null
        or (char_length(contact_email) <= 254 and contact_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
      );

comment on column public.profiles.contact_email is
  'Optional email the seller shares with buyers. Visible to signed-in users.';
