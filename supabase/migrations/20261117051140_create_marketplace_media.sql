-- Marketplace media metadata and private Storage access policies.
-- Object paths must follow: <user-id>/<avatars|shops|listings>/<resource-id>/<file-name>.

create table public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  storage_path text not null unique,
  position smallint not null default 0 check (position between 0 and 9),
  created_at timestamptz not null default now(),
  unique (listing_id, position)
);

create index listing_images_listing_id_idx
  on public.listing_images (listing_id);

alter table public.listing_images enable row level security;

revoke all on table public.listing_images from anon, authenticated;
grant select, insert, update, delete on table public.listing_images to authenticated;

create policy "Users can view images on visible listings"
  on public.listing_images for select to authenticated
  using (
    exists (
      select 1 from public.listings
      where listings.id = listing_images.listing_id
    )
  );
create policy "Owners can add images to their listings"
  on public.listing_images for insert to authenticated
  with check (
    exists (
      select 1 from public.listings
      where listings.id = listing_images.listing_id
        and listings.user_id = (select auth.uid())
    )
  );
create policy "Owners can update their listing images"
  on public.listing_images for update to authenticated
  using (
    exists (
      select 1 from public.listings
      where listings.id = listing_images.listing_id
        and listings.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.listings
      where listings.id = listing_images.listing_id
        and listings.user_id = (select auth.uid())
    )
  );
create policy "Owners can delete their listing images"
  on public.listing_images for delete to authenticated
  using (
    exists (
      select 1 from public.listings
      where listings.id = listing_images.listing_id
        and listings.user_id = (select auth.uid())
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'marketplace-media',
  'marketplace-media',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
on conflict (id) do nothing;

create policy "Authenticated users can view visible marketplace media"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'marketplace-media'
    and (
      owner_id = (select auth.uid()::text)
      or (storage.foldername(name))[2] = 'avatars'
      or (
        (storage.foldername(name))[2] = 'shops'
        and exists (
          select 1 from public.shops
          where shops.id::text = (storage.foldername(name))[3]
            and shops.is_published
        )
      )
      or (
        (storage.foldername(name))[2] = 'listings'
        and exists (
          select 1 from public.listings
          where listings.id::text = (storage.foldername(name))[3]
            and listings.published_at is not null
        )
      )
    )
  );

create policy "Users can upload their own marketplace media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'marketplace-media'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (
      (storage.foldername(name))[2] = 'avatars'
      or (
        (storage.foldername(name))[2] = 'shops'
        and exists (
          select 1 from public.shops
          where shops.id::text = (storage.foldername(name))[3]
            and shops.user_id = (select auth.uid())
        )
      )
      or (
        (storage.foldername(name))[2] = 'listings'
        and exists (
          select 1 from public.listings
          where listings.id::text = (storage.foldername(name))[3]
            and listings.user_id = (select auth.uid())
        )
      )
    )
  );

create policy "Users can update their own marketplace media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'marketplace-media'
    and owner_id = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'marketplace-media'
    and owner_id = (select auth.uid()::text)
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "Users can delete their own marketplace media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'marketplace-media'
    and owner_id = (select auth.uid()::text)
  );

comment on table public.listing_images is 'Ordered Storage object references for marketplace listings.';
