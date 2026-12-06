<p align="center">
  <img src="assets/icon.png" alt="Selli app icon" width="120" />
</p>

<h1 align="center">Selli</h1>

<p align="center">
  <strong>The campus marketplace for students on the move.</strong><br />
  Post what you're leaving behind, find what you need, and meet at a pickup spot on campus.
</p>

<p align="center">
  CS 147L · Autumn 2026 · Team 15 · iOS and Android · Expo + React Native + Supabase
  <br />
  Amesha Banjara · Bennie Nkwantabisa · Gil Silva · Henry Chang
</p>

---

## Demo video

<p align="center">
  <a href="https://www.youtube.com/watch?v=JGy0hN1iVoY">
    <img src="https://img.youtube.com/vi/JGy0hN1iVoY/maxresdefault.jpg" alt="Watch the Selli demo video on YouTube" width="640" />
  </a>
  <br />
  ▶️ <a href="https://www.youtube.com/watch?v=JGy0hN1iVoY"><strong>Watch the demo on YouTube</strong></a>
  · <a href="assets/selli-demo-video.mp4">Download the video</a> (MP4, 1080p, 8 min)
  <br />
  <sub>https://www.youtube.com/watch?v=JGy0hN1iVoY</sub>
</p>

## Screenshots

<p align="center">
  <img src="assets/selli-01-browse.png" alt="Browse: the Discover screen with search, category circles, and a grid of fresh finds" width="160" />
  <img src="assets/selli-02-listing.png" alt="A listing: a teal loveseat with its price, details, pickup spot, Contact seller, and Make an offer" width="160" />
  <img src="assets/selli-03-deal.png" alt="An accepted offer with next steps: offer accepted, paid, and handed off" width="160" />
  <img src="assets/selli-04-map.png" alt="The campus map in dark mode, with pickup spot pins and a Roble Hall card with walking directions" width="160" />
  <img src="assets/selli-05-alerts.png" alt="Item alerts: saved keywords and a push notification for a new matching lamp" width="160" />
</p>

<p align="center"><sub>Browse · Listing · Offers · Campus map · Item alerts</sub></p>

## Why Selli

Every quarter, students who are graduating, studying abroad, or moving off
campus have furniture, mini-fridges, textbooks, and dorm gear they can't take
with them, while incoming students need exactly those things. Today that trade
happens in scattered group chats where posts get buried and pickup details get
lost.

**How might we help students leaving campus turn their belongings into an
easy-to-shop sale they can share with their community?**

Selli gives each item a clean listing with photos, a price, its condition, and
a public pickup spot on campus. Buyers browse, filter, save, and get alerted
when what they want is posted, then make an offer or contact the seller
directly. Once a price is agreed, Selli walks both people through payment and
the handoff. Selli never moves money: sellers list how they'd like to be paid
(Cash, Venmo, Cash App, PayPal, Zelle, or Apple Pay) and the two people meet in
person.

## Features

**Browse and discover**
- A grid of everything for sale, with search, category chips, and tags that stay
  pinned while you scroll.
- Filters for price (free, under $10 … under $100), condition, and availability,
  and sorting by newest or price.
- Listing pages with a photo gallery, price, condition, tags, the pickup spot,
  and a link to the seller's page.
- Photo-first design: category circles with their own illustrations, large
  photos on cards, and photo collages for collections.

**Sell**
- Post a listing with up to 10 photos (camera or library), a price, a
  condition, and tags (pick from the list or create your own).
- Pick a public pickup spot by searching real places (MapTiler geocoding). Your
  saved spots are offered the next time you list something.
- Mark items **Available**, **Reserved**, or **Sold** (with a confirmation before
  selling), edit them, or delete them.
- Every seller is reachable: posting requires an email or phone number on your
  profile, and sellers who listed before that rule are asked to add one.

**Offers and the deal**
- **Make an offer** from any listing. The seller accepts, counters, or declines;
  the buyer can accept a counter or withdraw. Open offers expire after 48 hours
  (extendable once by a day), and an **Offers** inbox (Buying and Selling tabs, with a
  badge when it's your turn) keeps track of them.
- Accepting an offer reserves the item. Both people then check off **Paid** and
  **Handed off**, each step waiting on both sides; when both are done the item
  is marked **Sold**. Cancelling returns it to Available.
- After acceptance, the buyer sees the seller's payment handle (Venmo, Cash
  App, PayPal, Zelle, Apple Pay) with a link to that app, and both people can
  text or email each other about the meetup with a message already written.

**Campus map**
- Every public pickup spot that has items for sale, with a count on each pin.
- Tap a pin to see what's available there, open an item, or get walking
  directions.
- A draggable sheet lists spots and items under the map.
- Search spots by name, address, or item, with refreshes on focus, on pull,
  and every 20 seconds.

**Save, alert, and contact**
- Save items with the bookmark (tap again to unsave) and group them into named
  collections.
- **Item alerts:** save a keyword ("desk lamp", "mini fridge") and get a push
  notification when a matching item is posted.
- **Contact seller:** email, text, or call the seller with a message about the
  item already written, plus their payment options and pickup instructions.
- **Share** a listing through the phone's share sheet. The link opens the item
  in Selli, even after signing in first.
- Seller pages, and reporting a listing or a seller that breaks the community
  norms.

**Accounts**
- Email sign-up with confirmation that returns to the app, persistent sessions,
  and password changes.
- A four-step welcome tour that ends with agreeing to the community norms; it
  can be reviewed again from the **Me** tab.
- A profile with a photo, display name, contact email and phone, payment
  methods with a preferred one, and private payment handles.
- **Settings:** password changes, **Appearance** (Light, Dark, or System), and
  **Accessibility** (Reduce Motion, spoken confirmations).
- **Guest preview:** "Continue as guest" opens the real screens with clearly
  labeled sample data, and explains why an account is needed for posting,
  saving, or contacting.

## How Selli meets the requirements

| Requirement | How |
|---|---|
| **Navigation** | Root stack (Expo Router) containing an auth group, a three-tab navigator (Browse, Map, Me), and pushed screens: listing, seller, new/edit listing, offers inbox, offer, saved items, collection, item alerts, settings, edit profile, onboarding. Deep links open listings and the email-confirmation callback. |
| **Layout** | Nested rows and columns throughout: two-column listing grid, photo gallery with overlays, map with a pin sheet, bottom sheets for filters, contact, and reports. Layouts grow with the phone's text size and support rotation. |
| **Interactivity** | Filters and sorting, save/unsave with haptics, collections, offers and counteroffers, deal checklists, status changes, map pins and a draggable sheet, pull to refresh, photo capture, keyword alerts, share sheet, light/dark mode. |
| **Third-party libraries** | MapLibre React Native (`@maplibre/maplibre-react-native`), `react-native-webview` (map fallback), `react-native-svg`, `expo-image-picker`, `expo-image-manipulator`, `expo-haptics`, `expo-notifications`, AsyncStorage. |
| **External API** | MapTiler Geocoding API for pickup-spot search and MapTiler map tiles; Expo Push API for item alerts. |
| **Database** | Supabase Postgres (profiles, listings, images, tags, pickup spots, saved items, collections, reports, item alerts, push tokens, offers and their history, payment handles), Supabase Storage for photos, Supabase Auth, Supabase Realtime. Reads and writes on every main screen. |
| **Cross-platform** | iOS and Android from one codebase; platform-specific fonts, map renderer, and accessibility announcements. |
| **Design** | A documented design system ([DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)) and shared theme (`src/theme.ts`): Plus Jakarta Sans type scale, light and dark palettes that meet contrast requirements, spacing and button sizes, shared components, custom illustrations, sentence-case copy. |
| **Accessibility** | Screen-reader labels, roles, and states everywhere; spoken errors and results; Dynamic Type; Reduce Motion; dark mode. See [Accessibility](#accessibility). |
| **Splash and icon** | Custom bag icon (iOS + Android adaptive) and a "selli." wordmark splash with light and dark versions. |
| **Standalone build** | EAS `preview` profile (internal distribution, Android APK). |

## Going beyond

**Built from user feedback.** We tested the Sprint 1 prototype with the
teaching team and classmates and changed the product based on what we heard:

| What we heard | What we changed |
|---|---|
| Agreeing on a price over text felt awkward. | In-app offers with counters, expiry, and a shared checklist for payment and handoff. |
| "I can't contact the seller." | A Contact seller sheet (email, text, or call, with the message pre-filled), payment methods, and the pickup spot. Every seller must add an email or phone. |
| Multiple shops per person felt like Etsy, not a move-out sale. | Removed shops. Each listing has its own pickup spot, and the map shows spots with their items. |
| Showing shop locations could reveal where people live. | Only public pickup spots that sellers choose; no device location is ever requested. |
| On the map, the important information needed scrolling. | A full-screen map with a pin sheet and a searchable list of spots. |
| Reserved vs. sold was unclear, and status was hard to see. | Colored status pills, owner status controls, and a confirmation before marking sold. |
| Wanted saved items, filters, and tag search. | Saved items and collections, a filter sheet, category chips, and custom tags on cards. |
| The Post button wasn't at the bottom; no way back from some screens. | Post at the bottom of the form, and a consistent back/Cancel header on every pushed screen. |

**Technical depth and robustness**
- **Security by default:** Row Level Security on every table and on Storage.
  Owners alone can edit their listings, drafts stay private, photos are private
  and served through expiring signed URLs, and signed-out requests can't read
  marketplace data. Policies are covered by pgTAP tests.
- **Item alerts end to end:** a Postgres trigger matches new listings against
  saved keywords (word-start matching, ignoring case and punctuation) and sends
  Expo pushes through `pg_net` after the transaction commits, so a failed push
  never blocks a post. Where push isn't available (Expo Go, simulators), the app
  falls back to Supabase Realtime and local notifications while open.
- **Offers that can't be gamed:** every offer change goes through a Postgres
  function that checks whose turn it is, so nobody can act out of turn and a
  price can't change after acceptance. Clients can only read offers they're
  part of, payment handles stay private until an offer is accepted, and every
  step is recorded in `offer_events`.
- **Failure handling:** place search handles missing keys, rejected keys, quota
  limits, timeouts, offline requests, and empty results. The map keeps the last
  loaded spots when a refresh fails. Photo uploads are resized to 1600 px JPEG and
  rejected over 6 MB, and camera denial offers the library and a Settings
  shortcut.
- **Testing:** 134 unit tests, 4 pgTAP database test files, and 3 Maestro
  end-to-end flows (see [Testing](#testing)).

## Quick start

For graders and anyone running Selli from source.

**Prerequisites:** Node.js **22.23.3** (`nvm` reads `.nvmrc`), npm, and Expo Go or
the Selli development build on a phone.

```sh
nvm install && nvm use   # Node 22.23.3; the test command fails on Node 20
npm ci
```

1. Copy the `.env` file from our Canvas submission into the project root, next
   to `package.json`. If Canvas renamed it (for example `env.txt`), rename it
   back to `.env`.
2. Start the app:
   ```sh
   npm start             # Expo Go
   npm run start:dev     # Selli development build (native map, push)
   ```
   Add `:tunnel` (`npm run start:dev:tunnel`) if the phone and computer can't
   reach each other on the network.
3. Scan the QR code, then sign in with the test account from our Canvas
   submission, create an account, or tap **Continue as guest**.

To review the design with realistic photos and no account, run
`npm run start:fixtures`. It fills the screens with local sample listings that
never touch Supabase (see `assets/dev-fixtures/README.md`).

Everything except native push notifications and the native map works in Expo
Go; the map falls back to a web renderer there.

### Environment variables

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (client) key |
| `EXPO_PUBLIC_MAPTILER_API_KEY` | MapTiler key for place search and map tiles |
| `EXPO_PUBLIC_MAPTILER_MAPS_API_KEY` | Optional separate key for map tiles |

All of these are public client keys; no secret or service-role key is used by
the app. `.env` is ignored by Git, and `.env.example` shows the format. For
EAS builds, the same variables are set in the `development` and `preview`
EAS environments (`npx eas-cli@latest env:list preview`).

## Try it

1. **Continue as guest** to tour Browse, a listing, the Map, and Me with sample data.
2. Sign in, tap **Sell** on Browse to post a listing with a photo and a pickup
   spot (search "Green Library Stanford").
3. Find it on **Browse** (try the filters) and on the **Map**; open its pin and
   tap **Walking directions**.
4. Open the listing: share it, save it to a collection, and mark it **Reserved**
   then **Sold**.
5. From a second account, open the listing and tap **Make an offer**. Back on
   the first account, open **Offers** (the tag icon on Browse), accept or
   counter, then check off **Paid** and **Handed off** on both sides.
6. Tap the bell on Browse to add an item alert, then post a matching listing
   from a second account to receive the alert.
7. Open **Settings** (the gear on Browse) to switch between Light, Dark, and
   System, and to try Reduce Motion and spoken confirmations.

## Tech stack

- **App:** Expo SDK 58, React Native 0.88, React 19, TypeScript, Expo Router
  (file-based routing, typed routes).
- **Backend:** Supabase Auth, Postgres with Row Level Security, Storage,
  Realtime, and `pg_net` for outgoing pushes.
- **Maps and places:** MapLibre (native, with a WebView fallback) on MapTiler
  Streets tiles; MapTiler Geocoding for place search; Google Maps links for
  walking directions (no key).
- **Device:** image picker and manipulator, haptics, notifications, share
  sheet, deep links (`cs147l-26au-team15://`), over-the-air updates via EAS
  Update.

## Project structure

```text
src/app/(auth)/        Sign-in and sign-up
src/app/(tabs)/        Browse (index), Map, Me (profile)
src/app/               Pushed screens: item-detail, add-listing, seller, offers, offer,
                       saved-items, collection, alerts, settings, edit-profile,
                       onboarding, auth/callback (email confirmation)
src/components/        Shared UI: cards, chips, sheets, map, photo gallery, headers,
                       offer and deal views, illustrations
src/dev/               Design-review fixtures (only with EXPO_PUBLIC_UI_FIXTURES=1)
src/hooks/             Data hooks (pickup spots)
src/lib/               Supabase client and types, data access, validation, helpers
src/providers/         Auth, profile, offers, theme, and accessibility state
src/theme.ts           Light and dark colors, type scale, spacing, and sizes
DESIGN_SYSTEM.md       Design principles, tokens, components, and patterns
supabase/migrations/   Database schema, RLS policies, triggers
supabase/tests/        pgTAP tests for RLS and item alerts
tests/                 Unit tests (Node test runner)
.maestro/              End-to-end UI flows
assets/                App icon, Android adaptive icon, splash, fonts, screenshots,
                       dev fixture photos
scripts/               Icon and splash rendering scripts
wireframes/            Original wireframes from the proposal
```

## Backend (Supabase)

The schema is defined by the migrations in `supabase/migrations/`, applied in
order: listings, images, tags, pickup spots, saved items, Storage and its
policies, security hardening, payment methods, collections, contact email,
seller-created tags, reports, offers (with payment handles), item alerts,
and contact phone. Team 15's hosted project already
has all of them; **don't replay them against it**. For a new project, apply
them with `npx supabase db push`. The item alerts migration needs the
`pg_net` extension, which it enables.

Under **Authentication → URL Configuration**, add
`cs147l-26au-team15://auth/callback` to Additional Redirect URLs so email
confirmations return to the app. See [supabase/README.md](supabase/README.md)
for the Storage-policy repair notes.

## Testing

```sh
npm run typecheck        # TypeScript
npm test                 # 134 unit tests (Node 22.23.3)
npx supabase test db     # pgTAP: RLS, Storage, item alerts (needs Docker + `npx supabase start`)
npm run test:e2e         # Maestro flows: smoke, browse and navigation, listing lifecycle
```

Before a build, also run `npx expo-doctor` and `npx expo install --check`.

## Accessibility

Selli follows WCAG 2.2 AA and the iOS and Android accessibility guidelines.

- **Screen readers:** every icon button, photo, and pin has a spoken label;
  screen and section titles are headers; option groups use radio and checkbox
  roles with their state. Errors, saves, status changes, and search result
  counts are announced (iOS announcements, Android live regions).
- **Text size:** all text follows the phone's text size, and buttons and rows
  grow with it instead of clipping.
- **Contrast and targets:** text and icons meet 4.5:1 (3:1 for large text and
  icons), and controls are at least 44×44 points.
- **Reduce Motion:** follows the phone's setting or can be forced in
  **Settings → Accessibility**. Screens and sheets fade instead of sliding, and
  the map jumps instead of gliding.
- **Settings → Accessibility** also turns spoken confirmations on or off.

Preferences live in `src/providers/AccessibilityProvider.tsx`; helpers and
tests are in `src/lib/accessibility.ts` and `tests/accessibility.test.mjs`.

## Details

<details>
<summary><strong>Pickup-spot search (MapTiler)</strong></summary>

Create a MapTiler Cloud (free) key with **Allowed user-agent header** set to
`Selli/1.0` and **Allowed HTTP Origins** left empty, and put it in `.env` as
`EXPO_PUBLIC_MAPTILER_API_KEY`. In **New listing → Pickup spot → Add a pickup
spot**, search runs on submit, is biased toward Stanford, and never asks for the
device location. Location data © MapTiler © OpenStreetMap contributors.
Run `npm run test:locations` for the search unit tests.
</details>

<details>
<summary><strong>Campus map</strong></summary>

The map uses MapLibre with MapTiler's Streets style and keeps MapTiler
attribution visible. Spots at the same coordinates share a pin; sold items and
private spots never appear. **Stanford** recenters the map and **All spots**
fits the results. In Expo Go or older development builds the map runs in a
WebView with MapLibre GL JS (needs access to `unpkg.com`); development and
preview builds use native MapLibre. Missing keys or network errors keep the
spot list and directions working.
</details>

<details>
<summary><strong>Photos</strong></summary>

Listings take up to 10 photos from the camera or library. Photos are converted
to JPEG, resized to at most 1600 px, rejected above 6 MB, uploaded to the
private `marketplace-media` bucket under `<user-id>/listings/<listing-id>/`, and
read through expiring signed URLs. Profile photos work the same way. Camera
capture needs a physical phone.
</details>

<details>
<summary><strong>Item alerts and push notifications</strong></summary>

Alerts are saved keywords (`listing_alerts`); each phone registers its Expo push
token (`push_tokens`) through security-definer functions. When a listing is
published, `notify_listing_alerts()` sends one push per matching person
through Expo's push service. Tapping the notification opens the listing.
Without push (Expo Go, simulators, or declined permission), Selli listens for
new listings over Supabase Realtime while it's open and shows a local
notification. Push needs a development or preview build.
</details>

<details>
<summary><strong>Sharing and deep links</strong></summary>

Shared messages include the item's name, price, pickup spot, and a link
(`cs147l-26au-team15://item-detail?id=…` in builds, `exp://…` in Expo Go), never
the seller's email or payment details. Opening a link while signed out goes to
sign-in, then straight to the listing; deleted or unpublished listings say
they're no longer available.
</details>

<details>
<summary><strong>Builds (EAS)</strong></summary>

The teaching team configured Team 15's Expo owner, EAS project, URL scheme,
bundle identifier, and Android package; don't change them. The build leader
signs in with the course Expo account (`npx eas-cli@latest login`) and builds
only what's needed:

```sh
npx eas-cli@latest build --profile development --platform ios        # or android
npx eas-cli@latest build --profile development-simulator --platform ios
npx eas-cli@latest build --profile preview --platform ios             # or android (APK)
```

Physical iPhones must be registered in the course provisioning profile. Cloud
builds cost the course money, so check locally first: `npx expo-doctor`,
`npm run typecheck`, `npm test`, then `npx expo run:ios` on a simulator. A new
build is only needed after a native change (a native package, a plugin,
permissions, the icon, or the splash). JavaScript changes reach development
builds through `npm run start:dev` and preview builds through
`eas update --channel preview`; `runtimeVersion` follows the project
fingerprint, so updates only go to compatible builds.
</details>

<details>
<summary><strong>Design system and brand</strong></summary>

[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) is the guide for every screen: principles,
tokens, shared components, and patterns. Colors (light and dark), corner radii,
type sizes, and button sizes live in `src/theme.ts`; `ThemeProvider` picks the
palette from the Appearance setting. Text uses Plus Jakarta Sans (SIL Open Font
License, `assets/fonts/`) through `Text` and `TextInput` from
`src/components/Typography`. Reuse `Button`, `Chip`, `Segmented`, `EmptyState`,
`SearchField`, and `ScreenHeader` before writing new components. The icon is a cream shopping bag shaped
like an "S" on Selli red (#820202), rendered from `assets/icon-artwork.png` by
`scripts/render-icon.swift`. The splash is the "selli." wordmark (light, and
dark when the phone is in dark mode), rendered in Plus Jakarta Sans by
`scripts/render-brand.swift`. Both are native and only appear in a build.
</details>

## Known limitations

- **Messaging:** in-app chat was a stretch goal and isn't built. Offers happen
  in Selli; for everything else, buyers email, text, or call the seller from
  **Contact seller**.
- **Payments:** Selli never moves money. Payment steps are checklists both
  people confirm, and links open the seller's payment app.
- **Android push:** the build has no Firebase credentials, so on Android item
  alerts appear while Selli is open, not as background pushes.
- **Share links** open only on phones with Selli installed.
- **iPad:** not supported (`supportsTablet: false`).

## References

- [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/) ·
  [Expo Router](https://docs.expo.dev/router/installation/) ·
  [EAS build profiles](https://docs.expo.dev/build/eas-json/) ·
  [Expo environment variables](https://docs.expo.dev/guides/environment-variables/) ·
  [Expo push notifications](https://docs.expo.dev/push-notifications/overview/)
- [Supabase React Native Auth](https://supabase.com/docs/guides/auth/quickstarts/react-native) ·
  [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security) ·
  [pg_net](https://supabase.com/docs/guides/database/extensions/pg_net)
- [MapTiler Geocoding API](https://docs.maptiler.com/cloud/api/geocoding/) ·
  [MapLibre React Native](https://github.com/maplibre/maplibre-react-native)
