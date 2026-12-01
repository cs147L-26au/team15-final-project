-- Reports of listings or sellers that break Selli's community norms.
-- Anyone signed in can file a report; only the reporter can read their own
-- reports. The team reviews reports in the Supabase dashboard.

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  listing_id uuid references public.listings (id) on delete set null,
  reported_user_id uuid references auth.users (id) on delete set null,
  reason text not null
    constraint reports_reason_check
      check (reason in ('prohibited', 'scam', 'offensive', 'no_show', 'other')),
  details text not null default ''
    constraint reports_details_length check (char_length(details) <= 1000),
  created_at timestamptz not null default now(),
  constraint reports_has_subject check (listing_id is not null or reported_user_id is not null),
  constraint reports_not_self check (reported_user_id is distinct from reporter_id)
);

create index reports_listing_idx on public.reports (listing_id);
create index reports_reported_user_idx on public.reports (reported_user_id);

alter table public.reports enable row level security;

revoke all on table public.reports from anon, authenticated;
grant select, insert on table public.reports to authenticated;

create policy "Users can file reports"
  on public.reports for insert to authenticated
  with check ((select auth.uid()) = reporter_id);
create policy "Users can view their own reports"
  on public.reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

comment on table public.reports is
  'Community-norms reports on a listing or a seller. Reviewed by the team in the dashboard.';
