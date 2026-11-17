# Selli

Selli is a Stanford-focused marketplace prototype built with Expo, React Native,
Expo Router, and Supabase. The app combines the team's wireframe screens with a
fully functional Sprint 1 authentication and shop-management flow.

## Sprint 1 feature boundary

The following behavior uses the hosted Supabase project and is functional:

- Email/password sign-up, sign-in, and sign-out.
- Persistent mobile sessions using AsyncStorage.
- Persistent local guest previews without creating a Supabase user.
- Auth-protected shop creation and real shop-detail navigation.
- Creating a shop with a name and description.
- Fetching the authenticated user's shops in the **Me** tab.
- Opening a real shop detail screen.
- Capturing/selecting a cover photo, previewing or removing it, and saving it in
  private Supabase Storage. Saved covers appear in My shops and shop details.
- Loading and editing the account profile, choosing a profile photo, and opening
  account settings.
- Searching real pickup locations with MapTiler, selecting a place and pickup
  instructions, and saving them with a shop in Supabase.
- Publishing/unpublishing shops and their pickup locations, with owner-only
  editing enforced by Row Level Security.
- A live campus map of published shops, selectable pickup pins, shop search,
  and walking directions. Signed-in buyers can open published shop details.

Guests can explore the Browse, item, map, shop, My Items, and listing-form
wireframes. These experiences are backed by `src/mock-data.ts`; they communicate
the intended product direction for feedback but are not presented as completed
or persisted Sprint 1 features.

Authenticated accounts do not display this sample data. The **Me** tab displays
the user's Supabase shops, and **Map** displays published Supabase shops. The
Browse and My Items tabs are separate work in progress.

## Local setup

Use Node.js **22.23.3** and npm:

```sh
nvm use
npm ci
cp .env.example .env
```

Fill in the Supabase values from the Dashboard's **Connect** dialog and the
MapTiler search key described below:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
EXPO_PUBLIC_MAPTILER_API_KEY=your-maptiler-api-key
```

Only use a publishable key in the mobile app. Never expose a secret or
service-role key. `.env` is intentionally ignored by Git and must be shared with
teammates through a secure channel.

## Supabase schema

The reproducible shop schema, constraints, grants, and owner-only RLS policies
are in:

```text
supabase/migrations/20261116224945_create_shops.sql
```

The Team 15 hosted database already has this schema. Do not run the migration a
second time against that project. For a new Supabase project, review and apply
the migration through the team's normal migration workflow.

Later migrations define profiles, listings, courses, tags, pickup locations,
saved/cart relationships, listing images, and Storage RLS. These tables are now
available in the hosted project. Check the actual migration history before
applying SQL; do not replay existing table-creation migrations. See
[supabase/README.md](supabase/README.md) for the targeted Storage-policy repair.

Local pgTAP coverage is in `supabase/tests/shops_rls_test.sql`. With Docker
running:

```sh
npx supabase start
npx supabase test db
```

## Supabase authentication redirect

Email confirmations return to the installed Selli app through this callback:

```text
cs147l-26au-team15://auth/callback
```

In the hosted Supabase Dashboard, open **Authentication → URL Configuration**
and add that exact value under **Additional Redirect URLs**. The app passes this
URL during sign-up, consumes the confirmation tokens, and persists the resulting
session. The same value is recorded in `supabase/config.toml` for local Supabase.

Custom-scheme confirmation links require the course development build or a
standalone build with Selli installed. Expo Go is still useful for other UI work,
but it is not the target for this email-confirmation flow.

## Run the app

### MapTiler pickup-location search

Use a MapTiler Cloud Free account for the class prototype. Create a search API
key with **Allowed user-agent header** set to `Selli/1.0` and leave **Allowed HTTP
Origins** empty for native requests. Put it in `.env` as
`EXPO_PUBLIC_MAPTILER_API_KEY` and restart Expo. The key is included in the mobile
app, so it is not a server secret. Configure the same variable in the EAS
development/preview environments when creating standalone builds.

Sign in, open **Me → + New shop → Pickup location**, enter a place name such as
**Green Library Stanford**, and tap **Search**. The app explicitly fetches
MapTiler's Geocoding API with the required User-Agent, displays the returned
places, and biases results toward Stanford without requesting device location.
Search only runs on submit. Select a result, optionally add instructions, and
tap **Use this location**. Saving the shop persists its location; the shop detail
shows the saved pickup information and an **Open in Maps** link. Canceling the
picker preserves the previous selection and shop form. New shops and locations
remain private drafts. A failed shop insert attempts to remove its new location.

The picker handles missing keys, rejected credentials/restrictions, quota
errors, offline requests, timeouts, and empty results. Guest preview continues
to use sample data. Location search can be tested in Expo Go.

Location search data is provided by MapTiler / OpenStreetMap contributors.
References: [Geocoding API](https://docs.maptiler.com/cloud/api/geocoding/),
[API key settings](https://docs.maptiler.com/guides/developer/credentials/api-key/),
[Free plan and quotas](https://www.maptiler.com/cloud/pricing/).

Run the location integration unit checks with `npm run test:locations`.

### Published shops on the campus map

Sign in, create a shop with a pickup location selected from search, and publish
it from the shop detail screen. Open **Map**, or tap **View on campus map** on
your published shop. The map includes your own published shops and other
sellers' published shops. Drafts and private pickup locations never get pins.
If a published shop is missing pickup coordinates, its owner sees an **Edit
pickup location** action; other shops still remain available in the shop list.

Tap a pin or a shop in the list to select it. Search by shop name, description,
pickup name, or address. **Stanford** returns to campus and **All pins** fits
the current search results. Shops at the same coordinates share a counted pin;
**Next shop** cycles through them. **Open shop** shows the published shop's
details; only its owner sees editing and publishing controls. **Walking
directions** opens Google Maps with the pickup coordinates and walking mode.
That external link requires no Google API key or billing account. Selli does
not request or track the buyer's device location.

The shop feed refreshes on tab focus, when returning to the app, and every 20
seconds while the tab is active. Pull down or tap refresh for an immediate
update. A failed refresh keeps the last successfully loaded shops with an
error message. No Supabase Realtime setup or additional SQL is needed.

The map uses MapLibre with MapTiler's Streets style. It reuses
`EXPO_PUBLIC_MAPTILER_API_KEY`; optionally set
`EXPO_PUBLIC_MAPTILER_MAPS_API_KEY` to use a separate key with the same
`Selli/1.0` User-Agent restriction and blank HTTP Origins. Both map renderers
send that User-Agent. MapTiler branding and source attribution remain visible.
Map loads consume the existing MapTiler plan's quota; no Google Cloud project
is used. Missing keys or map/network errors retain the shop list and directions.

In Expo Go or an older development client, the map runs inside WebView using
MapLibre GL JS. New development builds use native MapLibre. Gil needs to rebuild
and reinstall the iOS/Android development clients to include the MapLibre
plugin and native dependencies; reloading JavaScript alone cannot add them.
The JS/CSS fallback assets require access to `unpkg.com`. Map styles/tiles
require access to `api.maptiler.com`.

Run `npm test` and `npm run typecheck`. On each physical platform verify: publish
then open Map, select a pin, search and clear, open another seller's shop, use
walking directions, unpublish and refresh, and retry after losing connectivity.
Also test two shops at the same pickup spot. Bundle exports check JavaScript
compatibility but do not replace a native development-build/device check.

### Start Expo

Expo Go remains useful for quick testing:

```sh
npm start
```

### Shop cover photos and the profile update

In **Me → + New shop**, use **Camera** or **Photo library** to choose one cover.
The preview can be replaced or removed before saving. Camera denial offers the
photo library, with a Settings shortcut when camera permission is permanently
denied. Canceling the system picker keeps the previous photo. Photos are
normalized to JPEG with a maximum dimension of 1600 pixels and rejected above
6 MB. No microphone permission is requested.

The bottom **Save shop** button stays available while scrolling; photo controls
and form fields lock while saving. Cancel/back navigation confirms discarding
unsaved changes. Saving uploads under
`<user-id>/shops/<shop-id>/cover.jpg`, then stores that path on the shop. Image
reads use expiring signed URLs for the private `marketplace-media` bucket.
Failed uploads or metadata writes attempt to remove temporary files and rows.

The incoming profile feature is integrated with cover rendering in My shops.
**Edit profile** retains display-name and avatar editing, and **Settings** retains
account actions. Both avatar and cover uploads read local images as ArrayBuffers.

ImagePicker, ImageManipulator, and FileSystem are included in the compatible
Expo Go runtime. Gil must rebuild existing development clients to include the
new native dependencies and camera permission configuration. Test camera capture
on a physical phone; the iOS simulator has no camera. Verify library selection,
denied camera permission, cancellation, replacing/removing a photo, and saving
then reopening a shop on both platforms.

Run `npm test` for location and cover-save failure/cleanup checks, and
`npm run typecheck` for the combined profile, camera, and location code.

For the Sprint 1 requirement, install the course development build and run:

```sh
npm run start:dev
```

Keep the phone and computer on the same network. If local connections are
blocked, use:

```sh
npm run start:dev:tunnel
```

## Sprint 1 demo

1. On the sign-in screen, tap **Continue as guest**.
2. Tour Browse, Map, My Items, an item, a sample shop, and the listing form.
3. Open **Me** and point out that guest preview data is clearly labeled and not
   presented as saved Supabase data.
4. Tap **Sign in**, then authenticate with a confirmed Supabase account.
5. Show the authenticated email in the **Me** tab.
6. Point out the green **Supabase live** badge next to **My shops**.
7. Pull down to demonstrate a live refresh.
8. Tap **+ New shop**, enter a name and description, and save.
9. Show the real shop detail screen.
10. Return to **Me** and show that the new shop was fetched from Supabase.
11. Open Supabase Table Editor → `shops` and show the matching row and `user_id`.
12. Close and reopen the app to demonstrate session persistence.
13. Sign out and show that protected write routes return to authentication.

For an RLS demonstration, sign in with a second account and show that the first
account's drafts are hidden, published shops are readable, and only the owner
can edit or unpublish them.

Before the graded demo, run this sequence on the actual course development build
on both iOS and Android if the team has access to both. Also verify an invalid
password, an empty shop name, airplane-mode loading errors, guest-mode restart,
and returning from guest preview to sign-in.

## Project structure

```text
src/app/(auth)/       Sign-in and sign-up routes
src/app/(tabs)/       Primary wireframe tab navigation
src/app/shops/[id]    Supabase-backed shop detail route
src/app/create-shop   Supabase-backed wireframe shop form
src/components/       Shared UI and wireframe components
src/lib/              Supabase client and database types
src/providers/        Authentication session provider
src/mock-data.ts      Data used only by prototype experiences
supabase/             Local config, migrations, and RLS tests
wireframes/           Original HTML wireframe references
```

## Development builds

The teaching team has already configured Team 15's Expo owner, EAS project ID,
URL scheme, iOS bundle identifier, Android package, and `expo-dev-client`.
Do not replace or register new identifiers.

The build leader should authenticate with their invited course Expo account:

```sh
npx eas-cli@latest login
npx eas-cli@latest whoami
npx eas-cli@latest project:info
```

Generate only the build needed for the target device:

```sh
# Physical-device development builds
npx eas-cli@latest build --profile development --platform ios
npx eas-cli@latest build --profile development --platform android

# iOS Simulator development build
npx eas-cli@latest build --profile development-simulator --platform ios

# Standalone preview builds
npx eas-cli@latest build --profile preview --platform ios
npx eas-cli@latest build --profile preview --platform android
```

Physical iOS devices must be registered in the course Apple Developer
provisioning profile. Installing a preview build replaces the development app
because both use the same app identity.

## Checks

Run these before pushing:

```sh
npm run typecheck
npx expo install --check
npx expo-doctor@latest
```

Both iOS and Android bundles should also be verified after navigation or
dependency changes:

```sh
npx expo export --platform ios --output-dir /tmp/selli-ios
npx expo export --platform android --output-dir /tmp/selli-android
```

## Remaining final-project work

- Replace the starter icon and splash image with Selli branding.
- Verify accessibility with VoiceOver and TalkBack.
- Test layouts across multiple iOS and Android screen sizes.
- Replace mock marketplace experiences with real data incrementally.
- Configure the public environment variables for standalone EAS environments.
- Produce and test the final standalone preview build.

## References

- [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [Expo Router](https://docs.expo.dev/router/installation/)
- [EAS build profiles](https://docs.expo.dev/build/eas-json/)
- [Expo environment variables](https://docs.expo.dev/guides/environment-variables/)
- [Supabase React Native Auth](https://supabase.com/docs/guides/auth/quickstarts/react-native)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
