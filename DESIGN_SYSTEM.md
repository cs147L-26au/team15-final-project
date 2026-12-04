# Selli Design System

This document describes the visual design system that is implemented in the Selli app today. Read it before building or changing any screen, so that every new feature looks and behaves like the rest of the product.

Each section separates what is **Implemented** (present in the code, with file locations) from what is **Proposed** (agreed direction that has not been built yet). Implemented values are the source of truth. If this document and the code disagree, the code in `src/theme.ts` wins, and this document should be updated.

---

## 1. Brand philosophy

Selli is a campus marketplace for Stanford students. The design should feel like a polished consumer product that happens to live on campus, not like a university system or a class project.

Five principles guide every decision.

1. **The items are the interface.** Photographs and prices carry the screen. Chrome, labels and containers recede so the listings can lead.
2. **Restraint over decoration.** Hierarchy comes from type size, weight and spacing before it comes from color, borders, shadows or boxes. When a screen feels weak, remove something before adding something.
3. **Cardinal is a signal, not a fill.** Cardinal red marks what is selected, linked or important. It covers roughly 5% of an ordinary screen.
4. **Youthful, not childish.** Confident type, warm neutrals and simple hand-drawn illustrations. No cartoon mascots, no exclamation-heavy copy, no novelty fonts.
5. **Connected to Stanford, not official.** Cardinal, Palo Alto green and campus places (pickup spots, buildings) create the connection. Selli never uses the Stanford seal, tree, block S, or official university typefaces.

---

## 2. Creative directions

The redesign brief defined two creative directions. Both are implemented as modes of one system rather than as two separate looks.

### Cardinal Minimal

A calm, white, photography-first product surface. Warm neutrals, near-black primary actions, and small, precise uses of Cardinal. This direction governs everyday use: browsing, listing details, selling, offers, profile and settings. It is implemented as **Selli Core**.

### Stanford Social

A more expressive, energetic direction for brand moments: deep saturated grounds, large display type, white text, and illustration. It carries the social, student side of the brand. It is implemented as **Selli Expressive**, and is used only where the product introduces itself or celebrates something.

---

## 3. Visual modes

### Selli Core (Implemented)

Used on every working screen.

- White background (`colors.background`), warm neutral panels (`colors.surfaceMuted`).
- Primary buttons are near-black (`colors.primary`) with white text. Primary actions are never Cardinal.
- Cardinal appears only as text or icon color (`colors.link`, `colors.accent`) and in soft selection fills (`colors.accentSurface`).
- Category tints give the grid warmth when listings have no photo.

### Selli Expressive (Implemented in one place)

Used for onboarding and brand moments.

- Full-bleed saturated grounds from `expressive` in `src/theme.ts`: `cardinal`, `green`, `charcoal`, `burgundy`.
- White text (`expressive.onGround`), ivory secondary text (`expressive.onGroundSoft`).
- The wordmark in its `inverse` tone, with a warm `expressive.glow` dot.
- Primary button inverted: white fill with text in the ground color.
- Expressive grounds are identical in light and dark mode.

Currently implemented in `src/components/OnboardingPage.tsx`, shown on `src/app/welcome-preview.tsx` (reachable from Settings, "Preview new welcome screen").

**Proposed:** replace the existing onboarding flow (`src/app/onboarding.tsx`, which still uses Core styling with beige icon tiles) with four Expressive pages, one ground per page. Possible future Expressive moments include a first-sale celebration and an accepted-offer confirmation. None of these are built.

### Dark mode (Implemented)

Users choose System, Light or Dark in Settings. Dark mode is not an inverted palette. It uses layered warm near-blacks (`#141210`, `#1F1C19`, `#2B2724`), a lighter Cardinal (`#F29A94`) for links and selection, and light primary buttons with dark text. Every light token has a dark counterpart with the same name, so screens never branch on the scheme to pick colors.

---

## 4. Color tokens

All tokens live in `src/theme.ts` (`lightColors`, `darkColors`). Screens read the active set with `useTheme()` or build styles with `useThemedStyles(makeStyles)` from `src/providers/ThemeProvider.tsx`. Never hard-code a hex value in a screen.

### Text

| Token | Light | Dark | Use for |
|---|---|---|---|
| `text` | #171717 | #F5F1EC | Headlines, prices, primary text |
| `textBody` | #3A3735 | #DCD5CE | Descriptions and longer body copy |
| `textSecondary` | #666666 | #B3ACA5 | Supporting lines, card detail lines, unselected tabs |
| `textMuted` | #625D58 | #A39C95 | Placeholders, hints, chevrons |

### Surfaces and borders

| Token | Light | Dark | Use for |
|---|---|---|---|
| `background` | #FFFFFF | #141210 | Screen background |
| `surfaceMuted` | #F4F2EF | #1F1C19 | Search field, chips, segmented-control track, quiet panels |
| `surfaceStrong` | #EBE7E2 | #2B2724 | Sold labels, pressed states |
| `placeholder` | #F4F2EF | #24201D | Behind media that has not loaded |
| `selectedFill` | #E7E3DE | #36312D | Chosen option in a neutral segmented control |
| `border` | #E5E2DF | #2F2A26 | Hairline dividers between rows |
| `borderStrong` | #878079 | #7D766F | Outlines on inputs and secondary buttons (3:1 for WCAG 1.4.11) |

### Actions and brand

| Token | Light | Dark | Use for |
|---|---|---|---|
| `primary` / `onPrimary` | #171717 / #FFF | #F5F1EC / #171717 | Primary buttons |
| `ink` / `onInk` | #171717 / #FFF | #F5F1EC / #171717 | Small dark fills: "Yours" badge, map pins |
| `link` | #8C1515 | #F29A94 | Text links, selected tab labels, inline actions |
| `accent` | #8C1515 | #F29A94 | Selection rings, badges, the wordmark dot |
| `accentSurface` | #F6E5E5 | #3A1C1C | Fill behind a selected chip or an active filter button |
| `ivory` | #F8F2E7 | #2A2521 | Soft brand panels, illustration grounds |

### Status

| Token | Use for |
|---|---|
| `success`, `successFill`, `successSurface` | Available, completed, free |
| `warning`, `warningSurface` | Reserved, pending, expiring |
| `danger`, `dangerFill`, `dangerSurface`, `dangerBorder` | Errors and destructive actions |
| `onFill` | White text on `dangerFill` and `successFill`, in both modes |

### Other

`overlay` is the translucent fill for controls floating over photos or the map. `backdrop` dims the screen behind sheets. `mapBackground` shows while map tiles load.

### Category tints

`categoryTints.light` and `categoryTints.dark` in `src/theme.ts`: `dorm` #EFE5D6, `style` #F3DFE1, `tech` #E5E8EC, `free` #E3EBE1, `transport` #F3EBCF, `neutral` #F4F2EF. Tags map to tints in `src/lib/categories.ts` (`categoryVisual`, `listingVisual`). Tints appear only behind category illustrations, never as backgrounds for text panels or buttons.

### Permitted usage

- Primary actions use `primary`. Destructive actions use `Button variant="danger"`.
- Cardinal (`link`, `accent`) is for selection, links, notification badges and the wordmark dot. It is not used for large fills, button backgrounds, or body text.
- Status meaning always pairs color with a word (StatusPill shows "Available", "Reserved", "Sold"). Never rely on color alone.
- Text pairs are tested at 4.5:1 or better in both palettes by `tests/appearance.test.mjs`. Add new text and background pairs to that test when you introduce them.

---

## 5. Typography

**Typeface:** Plus Jakarta Sans, bundled in `assets/fonts` (400, 500, 600, 700, 800, with the OFL license) and loaded in `src/app/_layout.tsx` before the splash screen hides.

**Always import `Text` and `TextInput` from `src/components/Typography.tsx`**, not from `react-native`. The wrapper turns `fontWeight` into the correct font file, which React Native cannot do on its own with custom fonts.

### Scale (`typography` in `src/theme.ts`)

| Variant | Size / line height | Weight | Tracking | Use |
|---|---|---|---|---|
| `display` | 38 / 42 | 800 | -1 | Expressive headlines only |
| `title` | 28 / 34 | 800 | -0.6 | Page titles ("Discover", "Welcome back") |
| `heading` | 20 / 26 | 700 | -0.3 | Section headings, empty-state titles |
| `priceLarge` | 24 / 30 | 800 | -0.5 | Price on the listing page |
| `price` | 17 / 22 | 800 | -0.2 | Price on cards |
| `bodyStrong` | 15 / 22 | 600 | | Emphasized body |
| `body` | 15 / 22 | 400 | | Body copy |
| `listingTitle` | 14 / 19 | 500 | | Item names on cards |
| `caption` | 13 / 18 | 400 | | Supporting information |
| `label` | 12 / 16 | 600 | | Small labels under icons and on chips |
| `eyebrow` | 11.5 / 14 | 700 | 1.2, uppercase | Eyebrows above headlines and detail section titles |

Use them by spreading: `{ ...typography.price, color: colors.text }`.

Rules:

- `eyebrow` is the only uppercase style.
- Prices are the heaviest element in a card. The item name sits below at a lighter weight.
- Do not introduce new sizes. Some older screens still use the `fontSize` tokens (`largeTitle` 28, `title` 17, `body` 15, `callout` 14, `caption` 13, `footnote` 12); those are acceptable but new work should use `typography`.
- Text follows the phone's text size (Dynamic Type). Do not set `allowFontScaling={false}`.

---

## 6. Spacing, layout and shape

### Spacing (`space`, 4pt grid)

`xxs` 4, `xs` 8, `sm` 12, `md` 16, `lg` 20, `xl` 24, `xxl` 32. `space.screen` (20) is the left and right padding on every screen. `space.grid` (12) is the gap between listing cards.

### Layout

- Two-column listing grid. Card width is `(screenWidth - 40 - 12) / 2`. Column gap 12, row gap 20.
- Headers sit close to the content they introduce. Avoid empty space above page titles.
- Separate list rows with hairline dividers (`border`), not with a box around each row.
- One container per idea. Do not nest a bordered card inside a filled card.

### Radius (`radius`)

`sm` 8 (error boxes), `md` 12 (buttons, inputs, photos, cards), `lg` 16, `sheet` 24 (top corners of bottom sheets), `pill` 999 (chips, compact buttons, badges).

### Sizes (`size`)

`button` 50 (full-size buttons), `touch` 44 (minimum tap target for every control).

### Elevation

Selli is flat. Hierarchy comes from fills and type. Shadows are not part of the system, except where the platform draws them for sheets.

---

## 7. Components

All paths are under `src/components/`.

| Component | File | Specification |
|---|---|---|
| Button | `ui.tsx` | Variants `primary` (near-black), `secondary` (white with `borderStrong` outline), `danger` (`dangerFill`). Sizes `regular` (50pt tall, radius 12) and `compact` (40pt pill). 16pt bold label, optional Ionicon. Pressed opacity 0.82, disabled 0.5. |
| Field | `ui.tsx` | Label above (13pt medium), 44pt input with `borderStrong` outline and radius 12. |
| ErrorMessage | `ui.tsx` | `dangerSurface` box with `danger` text; announced to screen readers. |
| FullScreenLoader | `ui.tsx` | Centered spinner with a label. |
| Wordmark | `Wordmark.tsx` | Lowercase "selli" in 800 weight with tight tracking and a Cardinal dot. Props `size`, `tone` (`core` or `inverse`). The only way to show the logo. |
| SelliHeader | `SelliHeader.tsx` | Top of tab screens: wordmark left, Offers and Alerts icons right (22pt icons in 44pt targets, Cardinal count badge). |
| ScreenHeader | `ScreenHeader.tsx` | Top of pushed screens: back chevron, then title. |
| SearchField | `SearchField.tsx` | Filled `surfaceMuted` field, search icon, clear button. No border. |
| SectionHeader | `SectionHeader.tsx` | `heading` title, optional detail, optional Cardinal action link. |
| CategoryCircle | `CategoryCircle.tsx` | 52pt tinted circle with a category drawing, label below. Selected: 2pt Cardinal ring and Cardinal label. |
| ListingCard | `ListingCard.tsx` | See section 9. |
| StatusPill | `StatusPill.tsx` | Dot plus word on a soft status fill. Sizes `small` and `large`. |
| EmptyState | `EmptyState.tsx` | See section 11. |
| OnboardingPage | `OnboardingPage.tsx` | See section 12. |
| ListingFiltersSheet | `ListingFiltersSheet.tsx` | Bottom sheet with `sheet` radius and the standard chip style. |
| GuestPreviewBanner | `GuestPreviewBanner.tsx` | One-line `surfaceMuted` strip, "Previewing with sample items", Cardinal "Sign in" link. |
| Avatar | `Avatar.tsx` | Photo or initials on a neutral circle. |
| Typography | `Typography.tsx` | `Text` and `TextInput` with brand font mapping. |

### Shared patterns without their own component

- **Chips** (filters, tags, condition, alert suggestions): `surfaceMuted` fill, pill radius, 34 to 36pt tall, 13 to 14pt medium text. Selected: `accentSurface` fill, 1.5pt `accent` border, `link` text in bold. An "add" chip uses a dashed `borderStrong` outline on the background. Implemented in `ListingFiltersSheet.tsx`, `app/add-listing.tsx` and `app/alerts.tsx`. **Proposed:** extract a shared `Chip` component.
- **Segmented control** (Me tabs, Offers tabs, Settings Theme and Reduce motion): `surfaceMuted` track with 4pt padding and radius 12; chosen option `selectedFill` with `text`; others `textSecondary`, 14pt semibold. Implemented in `app/(tabs)/profile.tsx` and `app/settings.tsx`. **Proposed:** extract a shared `Segmented` component.
- **Settings rows**: 52pt rows with a 20pt outline icon, label, optional value, and a chevron, separated by hairlines.

---

## 8. Iconography and illustration

### Icons (Implemented)

- Ionicons from `@expo/vector-icons` only.
- Outline icons by default. Use the filled version only to show a selected state (the focused tab, a saved bookmark).
- 22pt in headers, 18 to 20pt in rows and buttons, always inside a 44pt touch target.
- Icon color follows the text it accompanies. Cardinal only when the icon is itself a link or selected.

### Illustrations (Implemented)

Files are in `src/components/illustrations/`: `CategoryArt.tsx` (12 category drawings), `PriceTagsArt.tsx` (empty Offers), `WelcomeArt.tsx` (onboarding), and `palette.ts`.

Rules:

- Drawn as `react-native-svg` components, never as raster images.
- Near-black outlines at `STROKE` (1.8 units, about 1.75pt), warm ivory fills, Cardinal and Palo Alto green as the only accent colors.
- Colors come from `useIllustrationPalette()`, which adapts outlines and fills for dark mode. Do not hard-code colors in a drawing.
- Simple objects (furniture, price tags, listing cards), slightly tilted for life. No people, faces, mascots or campus landmarks.
- One illustration per screen at most.

---

## 9. Photography and listing cards

### Listing card (Implemented, `ListingCard.tsx`)

- Photo at a 4:5 portrait ratio, radius 12, filling the card width.
- With no photo: the category drawing on the category tint, chosen by `listingVisual(tags)`.
- Top right: save bookmark on a white circle. "Yours" ink badge on the seller's own items.
- StatusPill on the photo only when the item is Reserved or Sold. Available is the default and is not labeled. Sold photos are dimmed to 55% opacity.
- Below the photo, no container: price (`typography.price`), then name (`listingTitle`), then one `caption` detail line built by `cardDetail()` in `src/lib/listing-display.ts` (category, pickup place or time posted).

### Listing detail (Implemented, `app/item-detail.tsx`, `ListingPhotoGallery.tsx`)

- Full-width photo gallery at the top; with no photos, the category drawing and "No photos yet".
- Name and `priceLarge` on one line.
- Details as hairline-separated rows under an `eyebrow` section title, with a Cardinal "Walking directions" link.
- Seller row with avatar linking to the seller's storefront (`app/seller.tsx`).
- Contact seller (secondary) and Make an offer (primary) pinned at the bottom.

### Photography guidance

- Photos are user-supplied. Never add filters, tints, gradients or text overlays to them.
- Controls placed over a photo use a white circle or `overlay` fill so they stay legible on any image.
- **Proposed:** in-app guidance when listing (good light, plain background, one item per photo). Not built.

---

## 10. Navigation

Implemented:

- **Bottom tabs** (`app/(tabs)/_layout.tsx`): Browse, Map, Me. Labels in semibold. Outline icons, filled and Cardinal when focused.
- **Tab screens** start with `SelliHeader`. Offers and Alerts open from its icons.
- **Pushed screens** (listing, seller, offers, alerts, settings, edit profile) use `ScreenHeader` with a back chevron.
- **Selling** starts from the compact "+ Sell" button beside the "Discover" title on Browse and from "New listing" on Me. There is no Sell tab.
- **Browse** keeps search, filters and category circles sticky while the grid scrolls.
- **Sheets** (filters, contact seller, make offer, report) slide up from the bottom with a 24pt top radius over a `backdrop`.
- **Modal flows** (onboarding, new listing) close with an X or Cancel, not a back arrow.

---

## 11. Empty states

Implemented in `EmptyState.tsx`: one illustration, a `heading` title, one sentence of body text, and at most one compact button. No gray box around it.

Rules:

- Say what is empty, and what the person can do next, in plain terms. "No offers yet." not "Nothing to see here!"
- Offer an action only when there is a real next step (Sign in, Clear filters, New listing).
- Signed-out states use the same pattern with a Sign in action (see `app/offers.tsx`).
- Reuse an existing illustration before drawing a new one.

Currently using the full pattern: Browse with no results, Offers (empty and signed out). Some older empty states (Item alerts, collections) are a centered icon with a line of text; **Proposed:** move them to `EmptyState`.

---

## 12. Onboarding

Implemented in `OnboardingPage.tsx` and previewed on `app/welcome-preview.tsx`:

- Full-bleed Expressive ground.
- Inverse wordmark top left, close button top right.
- Illustration in the upper half.
- Eyebrow, then `display` headline (two short lines at most), then one or two sentences in `onGroundSoft`.
- Page dots, then a full-width white button with text in the ground color.

The live onboarding (`app/onboarding.tsx`) still uses the Core layout, now with the new wordmark. **Proposed:** move it to `OnboardingPage`, one ground per page (Cardinal, green, charcoal, burgundy), and keep the community norms content.

---

## 13. Motion and accessibility

Implemented in `src/providers/AccessibilityProvider.tsx`, `src/lib/accessibility.ts` and `src/lib/haptics.ts`. See also the Accessibility section of `README.md`.

- **Reduce Motion:** follows the phone setting unless overridden in Settings. When on, screens and sheets fade instead of sliding, and the map jumps instead of gliding. Read `reduceMotion` from the provider for any new animation.
- **Motion character:** short and functional. Fades and slides that explain where something came from. No bouncing, looping or decorative animation.
- **Haptics:** `tapFeedback()` for small confirmations, `successFeedback()` for completed actions. Use sparingly.
- **Screen readers:** every control has a role and label; states (selected, disabled, busy) are set. Use `announce()` for results that appear without navigation (saved, result counts). Errors announce themselves through `ErrorMessage`.
- **Contrast:** 4.5:1 for text, 3:1 for control outlines, tested in both modes.
- **Touch targets:** 44pt minimum, using `hitSlop` when the visible element is smaller.
- **Text size:** layouts must survive large Dynamic Type sizes. Allow wrapping; truncate only secondary lines.

---

## 14. Voice and copy

- Plain, warm and brief. Write like a capable student, not a brand.
- Sentence case everywhere ("Make an offer", not "Make An Offer"). Uppercase only through the `eyebrow` style.
- Prefer specific verbs on buttons: "Make an offer", "Add how buyers can pay", "Sign in".
- One sentence of explanation is usually enough. Move longer explanations into accessibility hints or help screens.
- No exclamation marks in interface text, no "Oops", no emoji in UI copy.
- Prices: "$15", and "Free" rather than "$0".
- Campus references are welcome (pickup spots, "on campus"); official university language is not.

---

## 15. Appropriate and inappropriate treatments

| Appropriate | Inappropriate |
|---|---|
| Near-black primary button | Cardinal-filled primary button |
| Cardinal text link or 2pt selection ring | Cardinal backgrounds on large panels or whole cards |
| Price and name sitting directly under the photo | Each card's text wrapped in a bordered box |
| Hairline dividers between rows | A bordered card around every row |
| One-line guest strip with a Sign in link | A multi-line colored banner repeated on every screen |
| Soft filled chips with a Cardinal selected state | Outlined chips on one screen, black chips on another |
| Status shown only when it is the exception (Reserved, Sold) | An "Available" badge on every card |
| Illustration, short title, one sentence, one action | Gray box with an icon and a paragraph |
| Category drawing on its tint when there is no photo | Stock photos or a generic gray image icon |
| `typography` tokens and `space` values | New one-off font sizes, paddings or hex colors |
| Spacing and type weight to create hierarchy | Shadows, gradients or extra colors to create hierarchy |
| Expressive grounds for onboarding and celebrations | Expressive grounds on browsing or transactional screens |
| The `Wordmark` component | Typed text, script fonts or images of the logo |

---

## 16. Where things live

| What | Location |
|---|---|
| Color, spacing, type, radius and size tokens | `src/theme.ts` |
| Theme context, `useTheme`, `useThemedStyles` | `src/providers/ThemeProvider.tsx` |
| Appearance preference storage | `src/lib/appearance.ts` |
| Font files and license | `assets/fonts/` |
| Font loading and splash screen | `src/app/_layout.tsx` |
| Brand `Text` and `TextInput` | `src/components/Typography.tsx` |
| Buttons, fields, errors, loader | `src/components/ui.tsx` |
| Shared components | `src/components/` (see section 7) |
| Illustrations and illustration palette | `src/components/illustrations/` |
| Category to drawing and tint mapping | `src/lib/categories.ts` |
| Card detail and time formatting | `src/lib/listing-display.ts` |
| Accessibility preferences and announcements | `src/providers/AccessibilityProvider.tsx`, `src/lib/accessibility.ts` |
| Haptics | `src/lib/haptics.ts` |
| Contrast tests | `tests/appearance.test.mjs` |

---

## 17. Building something new

Before adding a screen or component:

1. Reuse an existing component from section 7. If one is close, extend it with a prop rather than copying it.
2. Build styles with `const makeStyles = (colors: Colors) => StyleSheet.create({...})` and `useThemedStyles(makeStyles)`, so the screen works in light and dark mode.
3. Take every color, size, space and radius from `src/theme.ts`.
4. Import `Text` and `TextInput` from `components/Typography`.
5. Check the screen in light mode, dark mode, with a large text size, and with Reduce Motion on.
6. If you add a new text and background pair, add it to `tests/appearance.test.mjs`.
7. If you add a new token or shared component, document it here.
