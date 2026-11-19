# Selli Supabase schema

The committed migrations define the complete data foundation for the current
Selli product surface. They intentionally exclude messaging, payments,
transactions, and advanced themes.

## Data model

- `profiles`: public-safe display names, avatar paths, an optional contact
  email for buyers, and optional payment info (accepted methods plus a Venmo
  username). Selli does not process
  payments; Zelle contacts are shared in person, not stored. Emails stay
  private in `auth.users`.
- `shops`: seller-owned shops with optional cover image, pickup location,
  moving-out date, and an explicit publication flag.
- `listings`: standalone or shop-linked listings with price in integer cents,
  condition, availability, optional course, pickup location, and publication
  timestamp.
- `courses`: read-only course catalog populated by trusted database tooling.
- `tags` and `listing_tags`: reusable many-to-many listing categories.
- `pickup_locations`: seller-owned coordinates and instructions with an explicit
  public-visibility flag.
- `listing_images`: ordered Storage object references, limited to ten images per
  listing.
- `saved_items` and `cart_items`: private per-user relationships. Cart state is
  not a payment or transaction system.
- `storage.objects`: private `marketplace-media` bucket protected by owner and
  published-resource policies.

## Access model

- The `anon` role has no marketplace table access. Guest Preview remains local
  hardcoded data.
- Authenticated users can browse only published shops/listings and explicitly
  public pickup locations.
- Owners can read drafts and create, update, or delete their own content.
- RLS prevents assigning another seller's shop or pickup location to a listing.
- Courses and tags are client-readable but can only be managed by trusted
  database roles.
- Saved items and carts are visible only to their owning user.

## Review and apply

These files define the marketplace schema. Live app checks now confirm that the
hosted project has its tables and media bucket. Inspect the migration history
before applying them; existing objects do not prove that every migration was
recorded, and replaying CREATE TABLE statements can fail:

```text
supabase/migrations/20261117051136_create_marketplace_data.sql
supabase/migrations/20261117051140_create_marketplace_media.sql
supabase/migrations/20261117051721_harden_database_security.sql
```

With Docker running, validate locally first:

```sh
npx supabase start
npx supabase db reset
npx supabase test db
npx supabase db lint
```

The hosted project currently has `public.shops`, but no corresponding migration
history entry because the first shop migration was run manually. Before pushing
new migrations, repair only that already-applied version:

```sh
npx supabase migration repair 20261116224945 --status applied --remote --yes
npx supabase db push --dry-run --remote
```

Review the dry-run output and obtain team approval before running the mutating
command:

```sh
npx supabase db push --remote --yes
```

Do not mark the three new migrations as applied until their SQL has actually
run. Repairing migration history does not execute a migration; it only records
the pre-existing shop schema so the CLI does not try to recreate it.

After the migrations are approved and applied, regenerate client types instead
of hand-editing them:

```sh
npx supabase gen types typescript --local > /tmp/database.types.ts
```

Review the generated file before replacing `src/lib/database.types.ts`.

## Shop/listing media policy repair

`20261117090000_fix_marketplace_media_paths.sql` fixes a correlated-column
reference in the original Storage SELECT/INSERT policies. Inside the shop and
listing subqueries, bare `name` resolves to the resource's display name instead
of the outer Storage object path. The repair explicitly uses `objects.name`.
It preserves the bucket, owner checks, draft visibility, and publication checks.

This repair was applied through the hosted SQL Editor during integration. Before
the next CLI migration push, the build/database lead should check and reconcile
its migration-history entry with the existing migration history. Do not re-run
the earlier table-creation SQL to apply this repair.

The original failure was reproduced against PostgreSQL with the committed
migrations; the repair was checked for owned uploads, foreign/missing-resource
denial, private draft isolation, published media visibility, and owner-only
deletion. Supabase pgTAP regression coverage is in
`supabase/tests/marketplace_media_rls_test.sql` (`npx supabase test db`).

## Dashboard-only security setting

The live security advisor reports that leaked-password protection is disabled.
Enable it in **Authentication → Sign In / Providers → Email** when the project
plan supports it. This setting is not represented by a SQL migration.
