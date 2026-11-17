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
- Owner-only database access enforced by Row Level Security.

Guests can explore the Browse, item, map, shop, My Items, and listing-form
wireframes. These experiences are backed by `src/mock-data.ts`; they communicate
the intended product direction for feedback but are not presented as completed
or persisted Sprint 1 features.

Authenticated accounts do not display this sample data. Browse, My Items, and
Map show empty states until their corresponding live tables and relationships
are implemented; the **Me** tab displays only shops fetched from Supabase.

## Local setup

Use Node.js **22.23.3** and npm:

```sh
nvm use
npm ci
cp .env.example .env
```

Fill in `.env` with the values from the Supabase Dashboard's **Connect** dialog:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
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

The broader marketplace schema and media policies are prepared in later
migrations but have **not** been applied to the hosted project. They add
profiles, listings, courses, tags, pickup locations, saved/cart relationships,
listing images, and Storage RLS. Review [supabase/README.md](supabase/README.md)
before approving them.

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

Expo Go remains useful for quick testing:

```sh
npm start
```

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
account's shops are not visible.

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
