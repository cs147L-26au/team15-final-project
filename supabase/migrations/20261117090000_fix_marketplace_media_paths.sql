-- In a correlated subquery, an unqualified `name` resolves to shops.name or
-- listings.name, rather than the outer Storage object path. Qualify objects.name
-- so owners can upload covers/listing photos and buyers can read published media.
-- Ownership, private drafts, and the existing bucket remain unchanged.

alter policy "Authenticated users can view visible marketplace media"
  on storage.objects
  using (
    bucket_id = 'marketplace-media'
    and (
      owner_id = (select auth.uid()::text)
      or (storage.foldername(objects.name))[2] = 'avatars'
      or (
        (storage.foldername(objects.name))[2] = 'shops'
        and exists (
          select 1 from public.shops
          where shops.id::text = (storage.foldername(objects.name))[3]
            and shops.is_published
        )
      )
      or (
        (storage.foldername(objects.name))[2] = 'listings'
        and exists (
          select 1 from public.listings
          where listings.id::text = (storage.foldername(objects.name))[3]
            and listings.published_at is not null
        )
      )
    )
  );

alter policy "Users can upload their own marketplace media"
  on storage.objects
  with check (
    bucket_id = 'marketplace-media'
    and (storage.foldername(objects.name))[1] = (select auth.uid()::text)
    and (
      (storage.foldername(objects.name))[2] = 'avatars'
      or (
        (storage.foldername(objects.name))[2] = 'shops'
        and exists (
          select 1 from public.shops
          where shops.id::text = (storage.foldername(objects.name))[3]
            and shops.user_id = (select auth.uid())
        )
      )
      or (
        (storage.foldername(objects.name))[2] = 'listings'
        and exists (
          select 1 from public.listings
          where listings.id::text = (storage.foldername(objects.name))[3]
            and listings.user_id = (select auth.uid())
        )
      )
    )
  );
