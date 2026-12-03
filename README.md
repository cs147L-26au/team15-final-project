# Selli

Selli is a Stanford-focused marketplace prototype built with Expo, React Native,
Expo Router, and Supabase. Students post listings with photos and a pickup
spot, browse and filter what's for sale, save items into collections, find
pickup spots on a campus map, and contact sellers.

## Sprint 1 feature boundary

_Shops were part of Sprint 1 and have since been retired: each listing now has
its own optional pickup spot, the Map tab shows pickup spots with the items
available at each, and the Me tab shows collections. This section records what
Sprint 1 shipped. Older listings created under a shop still use that shop's
pickup spot._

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

**Guest preview.** "Continue as guest" opens the real app filled with sample
data from `src/lib/preview-data.ts`: Browse, listing pages, Me (with your listings), the Map
tab, Me, and Accessibility settings look exactly as they do when signed in. A
banner on each screen says it's a preview, and actions that need an account
(posting, saving, contacting a seller) explain why and offer to sign in.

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

Sign in, open **New listing → Pickup spot → Add a pickup spot**, enter a place
name such as **Green Library Stanford**, and tap **Search**. The app fetches
MapTiler's Geocoding API with the required User-Agent, displays the returned
places, and biases results toward Stanford without requesting device location.
Search only runs on submit. Select a result, optionally add instructions, and
tap **Use this location**. Posting or saving the listing saves the spot as
public so buyers see it on the listing and on the Map tab; your saved spots are
offered the next time you list something.

The picker handles missing keys, rejected credentials/restrictions, quota
errors, offline requests, timeouts, and empty results. Guest preview continues
to use sample data. Location search can be tested in Expo Go.

Location search data is provided by MapTiler / OpenStreetMap contributors.
References: [Geocoding API](https://docs.maptiler.com/cloud/api/geocoding/),
[API key settings](https://docs.maptiler.com/guides/developer/credentials/api-key/),
[Free plan and quotas](https://www.maptiler.com/cloud/pricing/).

Run the location integration unit checks with `npm run test:locations`.

### Pickup spots on the campus map

Open **Map** to see every public pickup spot that has items for sale. Each pin
shows how many items are available there; spots at the same coordinates share
a pin. Tap a pin or a spot in the list to see its items, open one, or get
**Walking directions** (Google Maps in walking mode, with no API key and no
device location). Search matches spot names, addresses, and item names.
**Stanford** returns to campus and **All spots** fits the current results.
Sold items and private spots never appear.

The feed refreshes on tab focus, when returning to the app, and every 20
seconds while the tab is active. Pull down or tap refresh for an immediate
update. A failed refresh keeps the last loaded spots with an error message.

The map uses MapLibre with MapTiler's Streets style. It reuses
`EXPO_PUBLIC_MAPTILER_API_KEY`; optionally set
`EXPO_PUBLIC_MAPTILER_MAPS_API_KEY` to use a separate key with the same
`Selli/1.0` User-Agent restriction and blank HTTP Origins. Both map renderers
send that User-Agent. MapTiler branding and source attribution remain visible.
Map loads consume the existing MapTiler plan's quota; no Google Cloud project
is used. Missing keys or map/network errors keep the spot list and directions.

In Expo Go or an older development client, the map runs inside WebView using
MapLibre GL JS. New development builds use native MapLibre. Gil needs to rebuild
and reinstall the iOS/Android development clients to include the MapLibre
plugin and native dependencies; reloading JavaScript alone cannot add them.
The JS/CSS fallback assets require access to `unpkg.com`. Map styles/tiles
require access to `api.maptiler.com`.

Run `npm test` and `npm run typecheck`. On each physical platform verify: post
a listing with a pickup spot, open Map, select its pin, search and clear, open
an item, use walking directions, mark the item sold and refresh, and retry after
losing connectivity.

### Start Expo

Expo Go remains useful for quick testing:

```sh
npm start
```

### Listing and profile photos

In **New listing**, use **Take photo** or **Library** to add up to 10 photos.
Camera denial offers the photo library, with a Settings shortcut when camera
permission is permanently denied. Photos are normalized to JPEG with a maximum
dimension of 1600 pixels and rejected above 6 MB. They upload to the private
`marketplace-media` bucket under `<user-id>/listings/<listing-id>/` and are read
through expiring signed URLs. **Edit profile** handles the display name and
profile photo the same way. Test camera capture on a physical phone; the iOS
simulator has no camera.

For the Sprint 1 requirement, install the course development build and run:

```sh
npm run start:dev
```

Keep the phone and computer on the same network. If local connections are
blocked, use:

```sh
npm run start:dev:tunnel
```

### Sharing listings

The share button on a listing opens the phone's Share sheet with the item's
name, price, pickup spot, and a link (`cs147l-26au-team15://item-detail?id=…`
in builds, an `exp://` link in Expo Go). The message never includes the
seller's email or payment details. Opening the link while signed out goes to
sign-in and then straight to the listing; in guest mode it asks the person to
sign in first. Links to deleted or unpublished listings say the listing is no
longer available. These links only open on phones with Selli installed.

## Sprint 1 demo

1. On the sign-in screen, tap **Continue as guest**.
2. Tour Browse, Map, Me (your listings), an item, a sample shop, and the listing form.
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

## Accessibility

Selli follows WCAG 2.2 AA and the iOS/Android accessibility guidelines:

- **Screen readers:** every icon button, photo, and pin has a spoken label;
  screen and section titles are headers; option groups use radio/checkbox
  roles with their state. Errors, saves, status changes, and search result
  counts are spoken as they happen (iOS announcements, Android live regions).
- **Text size:** all text follows the phone's text size (Dynamic Type / Font
  size); buttons and rows grow with it instead of clipping.
- **Contrast and targets:** text and icons meet 4.5:1 (3:1 for large text and
  icons); controls are at least 44×44 points.
- **Reduce Motion:** follows the phone's setting, or can be forced on or off in
  **Settings → Accessibility**. Screens and sheets fade instead of sliding, the
  map camera jumps instead of gliding, and the welcome tour stops scaling and
  shifting.
- **Settings → Accessibility** also turns spoken confirmations on or off and
  shows the current text size and screen reader state.

Preferences live in `src/providers/AccessibilityProvider.tsx` (stored on the
device); helpers and tests are in `src/lib/accessibility.ts` and
`tests/accessibility.test.mjs`.

## App icon and splash

The icon is a cream shopping bag shaped like an “S” on Selli red (#820202);
the splash screen shows the “Selli” wordmark in black on white. The icons are
made from the artwork in `assets/icon-artwork.png` by `scripts/render-icon.swift`
(`icon.png` for iOS, and `adaptive-icon.png`, sized to Android's safe zone, on
the same red set in `app.json`). The splash is made by
`scripts/render-brand.swift` with the same Snell Roundhand font as the in-app
logo. Icons and splash screens are native, so they appear only in a new
development or preview build, not in Expo Go.

## Design system

Shared colors, corner radii, type sizes, and button sizes live in
`src/theme.ts`. Use `Button` from `src/components/ui.tsx` for main actions
(50pt tall, 12pt corners), `ErrorMessage` for errors, and `ScreenHeader` for
the top bar of screens opened from another screen. Forms (New listing, Edit
profile) use Cancel and Save/Post in the top bar instead of a back arrow.
Text is sentence case ("Your listings", "Saved and collections").

## Project structure

```text
src/app/(auth)/       Sign-in and sign-up routes
src/app/(tabs)/       Primary wireframe tab navigation
src/app/add-listing   New and edit listing form (photos, pickup spot)
src/app/item-detail   Listing page, contact seller, owner status controls
src/app/saved-items   Saved items and collections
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

## Before paying for an EAS build

Each cloud build costs the course money, so check everything locally first:

1. `npx expo-doctor` passes, plus `npm run typecheck` and `npm test`.
2. Build locally for free: `npx expo run:ios` (simulator) and, if the Android
   SDK is installed, `npx expo run:android`. Open Browse, Map, a listing, and
   the photo picker in that build.
3. The EAS environment has the public keys (`eas env:list development` and
   `eas env:list preview`): `EXPO_PUBLIC_SUPABASE_URL`,
   `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EXPO_PUBLIC_MAPTILER_API_KEY`.
4. Supabase → Authentication → URL Configuration lists
   `cs147l-26au-team15://auth/callback` under Additional Redirect URLs.

After that, one development build lasts until a native change (a new native
package, a plugin, permissions, icon, or splash). JavaScript changes reach a
development build from `npm run start:dev`, and reach preview builds with
`eas update --channel preview` instead of a new build. `runtimeVersion` uses the
project fingerprint, so an update is only offered to builds it is compatible
with; `npx expo-updates fingerprint:generate` shows whether native code changed.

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
