-- Sellers can add their own tags from the listing form ("+ New").
-- Tags stay a shared list: create_tag() returns the existing tag when one
-- matches regardless of case or spacing, so "desk lamp" and "Desk Lamp" don't
-- become two tags. Direct inserts stay closed; the function is the only way in.

create unique index if not exists tags_name_lower_key on public.tags (lower(name));

create or replace function public.create_tag(tag_name text)
returns public.tags
language plpgsql
security definer
set search_path = ''
as $$
declare
  cleaned text := regexp_replace(btrim(coalesce(tag_name, '')), '\s+', ' ', 'g');
  result public.tags;
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to add tags.' using errcode = '42501';
  end if;
  if char_length(cleaned) not between 1 and 40 then
    raise exception 'Tags must be 1 to 40 characters.' using errcode = '22023';
  end if;

  select * into result from public.tags where lower(name) = lower(cleaned) limit 1;
  if found then
    return result;
  end if;

  insert into public.tags (name) values (cleaned)
  on conflict do nothing
  returning * into result;

  -- Someone else created the same tag a moment ago.
  if result.id is null then
    select * into result from public.tags where lower(name) = lower(cleaned) limit 1;
  end if;
  return result;
end;
$$;

revoke execute on function public.create_tag(text) from public, anon;
grant execute on function public.create_tag(text) to authenticated;

comment on function public.create_tag(text) is
  'Returns the tag matching tag_name (case-insensitive), creating it if needed. Signed-in users only.';
