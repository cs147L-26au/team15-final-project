# Selli Design System

This document describes the visual design system as it is implemented in the Selli app. Read it before building or changing any screen, so that every new feature looks and behaves like the rest of the product.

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

The short version: more visual, not more cluttered; more branded, not more red; more expressive, not more childish; more polished, not more complicated.

---

## 2. Creative direction

The redesign brief named two creative directions. They are not two separate modes. They are two qualities present everywhere in the product, at different strengths.

### Cardinal Minimal

Calm, white, precise. Warm neutrals, near-black primary actions, small and exact uses of Cardinal, generous but not empty space. It sets the **surface** of the everyday product: how screens are built, how actions look, how much color is allowed.

### Stanford Social

Energetic, visual, student-made. Things you can see rather than read: photographs, illustrated categories, people's storefronts, saved collections. It sets the **content** of the everyday product, and becomes the whole look in brand moments.

### How they combine (Implemented)

| Where | Cardinal Minimal supplies | Stanford Social supplies |
|---|---|---|
| Browse | White ground, black "+ Sell", quiet search | Photography-first grid, illustrated category circles |
| Listing page | Hairline detail rows, one primary action | Full-bleed photo gallery |
| Seller page | Restrained type and stats | Storefront cover built from their photos |
| Me and Saved | Soft segmented tabs, hairline rows | Photo collages for collections, thumbnails on every row |
| Offers and purchases | Neutral rows, one urgent color | Item thumbnails, visual deal progress |
| Empty states | One short title and sentence | A small drawing that says what belongs there |
| Onboarding | Clear steps, real rules | Full Selli Expressive: deep grounds, display type, large art |
| Sign-in and registration | Plain fields, one primary action | Full Selli Expressive: one solid ground, oversized wordmark |

**Selli Expressive** is where the Stanford Social qualities become fully pronounced. **Selli Core** is the everyday product, where they live inside a Cardinal Minimal surface.

---

## 3. Visual modes

### Selli Core (Implemented)

Used on every working screen.

- White background (`colors.background`), warm neutral panels (`colors.surfaceMuted`).
- Primary buttons are near-black (`colors.primary`) with white text. Primary actions are never Cardinal.
- Cardinal appears only as text or icon color (`colors.link`, `colors.accent`), in soft selection fills (`colors.accentSurface`), and in count badges.
- Category tints give the grid warmth when a listing has no photo.

### Selli Expressive (Implemented)

Used for onboarding and brand moments.

- Full-bleed saturated grounds from `expressive` in `src/theme.ts`: `cardinal`, `green`, `charcoal`, `burgundy`.
- White text (`expressive.onGround`), ivory secondary text (`expressive.onGroundSoft`), warm `expressive.glow` for eyebrows and sparkles.
- The wordmark in its `inverse` tone.
- Primary button inverted: white fill with text in the current ground color. Secondary controls are white outlines.
- Expressive grounds are identical in light and dark mode.

Implemented in `src/app/onboarding.tsx` (see section 12) and in the deal moment, `src/components/DealMoment.tsx`: a full-screen page shown once to both people when an offer is accepted ("Sold." on Cardinal for the seller, "It's yours." on green for the buyer) and when the deal is finished (charcoal). It shows the item's photo on a tilted ivory card with a check, and leads to the offer's next steps. Which deals get a moment, and which have been seen, is decided in `src/lib/deal-moments.ts`.

**Proposed:** further Expressive moments such as a first-listing celebration. Not built.

### Dark mode (Implemented)

Users choose System, Light or Dark in Settings. Dark mode is not an inverted palette. It uses layered warm near-blacks (`#141210`, `#1F1C19`, `#2B2724`), a lighter Cardinal (`#F29A94`) for links and selection, and light primary buttons with dark text. Every light token has a dark counterpart with the same name, so screens never branch on the scheme to pick colors. Illustrations adapt through `useIllustrationPalette()`.

---

## 4. Color tokens

All tokens live in `src/theme.ts` (`lightColors`, `darkColors`). Screens read the active set with `useTheme()` or build styles with `useThemedStyles(makeStyles)` from `src/providers/ThemeProvider.tsx`. Never hard-code a hex value in a screen.

### Text

| Token | Light | Dark | Use for |
|---|---|---|---|
| `text` | #171717 | #F5F1EC | Headlines, prices, primary text |
| `textBody` | #3A3735 | #DCD5CE | Descriptions and longer body copy |
| `textSecondary` | #666666 | #B3ACA5 | Supporting lines, card detail lines, unselected tabs, section eyebrows |
| `textMuted` | #625D58 | #A39C95 | Placeholders, hints, chevrons |

### Surfaces and borders

| Token | Light | Dark | Use for |
|---|---|---|---|
| `background` | #FFFFFF | #141210 | Screen background, controls floating on photos and the map |
| `surfaceMuted` | #F4F2EF | #1F1C19 | Search field, chips, segmented-control track, icon circles, quiet panels |
| `surfaceStrong` | #EBE7E2 | #2B2724 | Sold labels, pressed states, empty progress bars |
| `placeholder` | #F4F2EF | #24201D | Behind media that has not loaded |
| `selectedFill` | #E7E3DE | #36312D | Chosen option in a segmented control |
| `border` | #E5E2DF | #2F2A26 | Hairline dividers between rows and sections |
| `borderStrong` | #878079 | #7D766F | Outlines on text inputs and secondary buttons (3:1 for WCAG 1.4.11) |

### Actions and brand

| Token | Light | Dark | Use for |
|---|---|---|---|
| `primary` / `onPrimary` | #171717 / #FFF | #F5F1EC / #171717 | Primary buttons |
| `ink` / `onInk` | #171717 / #FFF | #F5F1EC / #171717 | Small dark fills: "Yours" badge, map pins |
| `link` | #8C1515 | #F29A94 | Text links, selected chip text, inline actions, "your turn" status |
| `accent` | #8C1515 | #F29A94 | Selection rings and outlines, count badges, the wordmark dot, urgent dots |
| `accentSurface` | #F6E5E5 | #3A1C1C | Behind a selected chip, an active filter button, an alert bell |
| `ivory` | #F8F2E7 | #2A2521 | Soft brand panels, illustration grounds |

### Status

| Token | Use for |
|---|---|
| `success`, `successFill`, `successSurface` | Available, completed steps, Bought and Sold, free items, pickup pins |
| `warning`, `warningSurface` | Reserved, pending, safety notices |
| `danger`, `dangerFill`, `dangerSurface`, `dangerBorder` | Errors and destructive actions |
| `onFill` | White text or icons on `dangerFill` and `successFill`, in both modes |

### Other

`overlay` is the translucent fill for controls floating over photos or the map. `backdrop` dims the screen behind sheets. `mapBackground` shows while map tiles load.

### Category tints

`categoryTints.light` and `categoryTints.dark` in `src/theme.ts`: `dorm` #EFE5D6, `style` #F3DFE1, `tech` #E5E8EC, `free` #E3EBE1, `transport` #F3EBCF, `neutral` #F4F2EF. Tags map to drawings and tints in `src/lib/categories.ts` (`categoryVisual`, `listingVisual`). Tints appear only behind category drawings, never as backgrounds for text panels or buttons.

### Permitted usage

- Primary actions use `primary`. Destructive actions use `Button variant="danger"` or a plain `danger` text link.
- Cardinal (`link`, `accent`) is for selection, links, count badges, "your turn" signals and the wordmark dot. It is not used for large fills, button backgrounds, body text, or as a "preferred" highlight.
- Green (`success`) means done or available, and marks pickup places. It is not decoration.
- Status meaning always pairs color with a word or an icon. Never rely on color alone.
- Text pairs are tested at 4.5:1 or better in both palettes by `tests/appearance.test.mjs`. Add new text and background pairs to that test when you introduce them.

---

## 5. Typography

**Typeface:** Plus Jakarta Sans, bundled in `assets/fonts` (400, 500, 600, 700, 800, with the OFL license) and loaded in `src/app/_layout.tsx` before the splash screen hides.

**Always import `Text` and `TextInput` from `src/components/Typography.tsx`**, not from `react-native`. The wrapper turns `fontWeight` into the correct font file, which React Native cannot do on its own with custom fonts.

### Scale (`typography` in `src/theme.ts`)

| Variant | Size / line height | Weight | Tracking | Use |
|---|---|---|---|---|
| `display` | 38 / 42 | 800 | -1 | Expressive headlines, the big price on an offer |
| `title` | 28 / 34 | 800 | -0.6 | Page titles ("Discover", "Welcome back", "Pickup location") |
| `heading` | 20 / 26 | 700 | -0.3 | Section headings, sheet titles, empty-state titles |
| `priceLarge` | 24 / 30 | 800 | -0.5 | Price on the listing page, the offer price field |
| `price` | 17 / 22 | 800 | -0.2 | Prices on cards and rows |
| `bodyStrong` | 15 / 22 | 600 | | Row titles, item names in rows |
| `body` | 15 / 22 | 400 | | Body copy, settings labels |
| `listingTitle` | 14 / 19 | 500 | | Item names on cards |
| `caption` | 13 / 18 | 400 | | Supporting information |
| `label` | 12 / 16 | 600 | | Small labels, status lines, field labels in sheets |
| `eyebrow` | 11.5 / 14 | 700 | 1.2, uppercase | Section labels in lists and settings, onboarding eyebrows |

Use them by spreading: `{ ...typography.price, color: colors.text }`.

Rules:

- `eyebrow` is the only uppercase style. In Core it is `textSecondary`; on Expressive grounds it is `expressive.glow`.
- Prices are the heaviest element in a card or row. The item name sits beside or below at a lighter weight.
- Do not introduce new sizes. Some older code still uses the `fontSize` tokens; new work should use `typography`.
- Text follows the phone's text size (Dynamic Type). Do not set `allowFontScaling={false}`.

---

## 6. Spacing, layout and shape

### Spacing (`space`, 4pt grid)

`xxs` 4, `xs` 8, `sm` 12, `md` 16, `lg` 20, `xl` 24, `xxl` 32. `space.screen` (20) is the left and right padding on every screen. `space.grid` (12) is the gap between listing cards.

### Layout

- Two-column listing grids (Browse, seller pages, Saved, collections). Card width is `(screenWidth - 40 - 12) / 2`. Column gap 12, row gap 20.
- Headers sit close to the content they introduce. Avoid empty space above page titles.
- **Sections are a label and rows, not boxes.** A small `eyebrow` label, then rows separated by hairline (`StyleSheet.hairlineWidth`) `border` dividers. Settings, Offers, Purchases, Alerts, the map list and the contact sheet all follow this.
- One container per idea. Do not nest a bordered card inside a filled card. Filled panels are reserved for things that must stand apart: a safety notice, a reserved notice, the selected pickup spot.

### Radius (`radius`)

`sm` 8 (error boxes, small thumbnails), `md` 12 (buttons, inputs, photos, thumbnails, collages), `lg` 16, `sheet` 24 (top corners of every bottom sheet), `pill` 999 (chips, compact buttons, badges, map controls).

### Sizes (`size`)

`button` 50 (full-size buttons), `touch` 44 (minimum tap target for every control).

### Elevation

Selli is flat. The only shadows are on controls that float over photos or the map (save and corner buttons on cards, map search and controls, the map sheet), where they keep white controls legible on any image.

---

## 7. Components

All paths are under `src/components/`.

| Component | File | Specification |
|---|---|---|
| Button | `ui.tsx` | Variants `primary` (near-black), `secondary` (white with `borderStrong` outline), `danger`. Sizes `regular` (50pt, radius 12) and `compact` (40pt pill). 16pt bold label, optional Ionicon. Pressed opacity 0.82, disabled 0.5. |
| Field | `ui.tsx` | Label above (13pt medium), 44pt input with `borderStrong` outline and radius 12. |
| ErrorMessage, FullScreenLoader | `ui.tsx` | Error box announced to screen readers; centered spinner with a label. |
| **Chip** | `Chip.tsx` | The only chip. Soft `surfaceMuted` fill, pill radius, 36pt tall, 14pt medium. Selected: `accentSurface` fill, 1.5pt `accent` border, bold `link` text. `variant="add"` is a dashed outline for starting something new. `role` is `button`, `radio` or `checkbox`. Can hold its own controls (the inline new-tag field). Used in filters, tags, condition and alert suggestions. |
| **Segmented** | `Segmented.tsx` | The only segmented control. `surfaceMuted` track, 4pt padding, radius 12; chosen option `selectedFill` with `text`; others `textSecondary`, 14pt semibold. Optional Cardinal count badge. `role="tablist"` to switch views (Me, Offers), `"radiogroup"` for settings (Theme, Reduce motion). |
| **ListingThumb** | `ListingThumb.tsx` | Square listing photo for rows (56pt by default, radius 12), dimmable for finished items. Without a photo, the category drawing on its tint. Used in offers, purchases, alerts, the map, My listings and the offer sheet. |
| **PhotoCollage** | `PhotoCollage.tsx` | Collection cover: one photo fills, two split, three make one tall and two stacked, four make a grid, with 2pt gaps. Fallback content when empty. |
| **DealProgress** | `DealProgress.tsx`, `lib/deal-stages.ts` | The four stages of a deal: Accepted, Paid, Handed off, Done. A stage is green only when both people have checked off their side; when one has and the other hasn't, it is amber with "Waiting on buyer" or "Waiting on seller". `compact` is four short bars for rows; `full` is dots with labels for the offer page, where a note tells the person being waited on what is left (amber) and tells the other person who they are waiting on (neutral). Read aloud as, for example, "1 of 4 steps done. Paid is waiting on the seller." |
| ListingCard | `ListingCard.tsx` | See section 9. `corner` replaces the save button with a `CardCornerButton` (remove from saved or from a collection). |
| EmptyState | `EmptyState.tsx` | See section 11. |
| Wordmark | `Wordmark.tsx` | Lowercase "selli" in 800 weight with a Cardinal dot. `tone` is `core` or `inverse`. The only way to show the logo. |
| SelliHeader | `SelliHeader.tsx` | Top of tab screens: wordmark, then Offers (with Cardinal count badge), Alerts and Settings. Settings lives only here, so it is one tap away from Browse and Me. |
| KeyboardDoneBar | `KeyboardDoneBar.tsx` | A "Done" bar on top of the iOS keyboard. Every screen and sheet with a text field renders one: `placement="inline"` as the last child inside its KeyboardAvoidingView, otherwise `"overlay"` as the last child of the screen or modal. It follows keyboard events rather than InputAccessoryView, which does not show reliably inside modals. No keyboard may be left without a way to close it. |
| PickupLocationPicker | `PickupLocationPicker.tsx` | Search comes first. While the keyboard is open, the introductory art and Use this location footer are hidden to give typing space; the small Done bar remains available. Confirmation returns after the keyboard closes. |
| ScreenHeader | `ScreenHeader.tsx` | Top of pushed screens: back chevron, then title. |
| SearchField | `SearchField.tsx` | Filled `surfaceMuted` field with a search icon and clear button. The icon identifies it, so it needs no border. |
| SectionHeader | `SectionHeader.tsx` | `heading` title, optional detail, optional Cardinal action link. |
| CategoryCircle | `CategoryCircle.tsx` | 52pt tinted circle with a category drawing, label below. Selected: 2pt Cardinal ring and Cardinal label. |
| StatusPill | `StatusPill.tsx` | Dot plus word on a soft status fill. Shown only when status is the exception. |
| GuestPreviewBanner | `GuestPreviewBanner.tsx` | One-line `surfaceMuted` strip, "Previewing with sample items", Cardinal "Sign in". |
| ListingFiltersSheet, MakeOfferSheet, ContactSellerSheet | | Bottom sheets with 24pt top corners, a `heading` title, a thumbnail of the item where there is one, and hairline-divided rows. |
| Avatar, Typography | `Avatar.tsx`, `Typography.tsx` | Photo or initials; brand `Text` and `TextInput`. |

### Shared patterns

- **Save bookmark:** tapping saves and opens the collections sheet; tapping a saved bookmark unsaves (asking first only if the item is in a collection); long-press changes its collections.
- **Rows:** a 36 to 64pt visual on the left (thumbnail, icon circle or avatar), `bodyStrong` title, `caption` detail, price or control on the right, hairline divider below. No box around the row.
- **Icon circles:** a 36pt `surfaceMuted` circle (or a tinted one with meaning: `accentSurface` for alerts, `successSurface` for pickup places) behind an 18pt icon. They replace bordered tiles.
- **Stacked thumbnails:** up to three 36 to 40pt thumbnails overlapping by 12 to 14pt with a 2pt ring in the background color, to show "what's here" in one glance (alerts, other pickup spots).
- **Floating controls:** white, round, with a soft shadow, over photos and the map.

---

## 8. Iconography and illustration

### Icons (Implemented)

- Ionicons from `@expo/vector-icons` only.
- Outline icons by default. Filled versions show a selected or "on" state (the focused tab, a saved bookmark, a set alert, a pickup pin).
- 22pt in headers, 18 to 20pt in rows and buttons, always inside a 44pt touch target.
- Icon color follows the text it accompanies. Cardinal only when the icon is itself a link or selected; green only for done or place.

### Illustrations (Implemented)

All in `src/components/illustrations/`, drawn as `react-native-svg` components.

| Family | File | Drawings |
|---|---|---|
| Category | `CategoryArt.tsx` | 12 small objects on a 32pt grid, for categories and photo-less listings |
| Empty states | `EmptyArt.tsx`, `PriceTagsArt.tsx` | `AlertsArt` (bell with a tag), `CollectionsArt` (fanned cards, one bookmarked), `PurchasesArt` (bag with a green check), `SearchArt` (magnifier over a dashed card), `ListingsArt` (camera), `PickupArt` (pin on a folded map), `PriceTagsArt` (two tags) |
| Expressive | `WelcomeArt.tsx`, `OnboardingArt.tsx` | `WelcomeArt` (two listing cards), `HandoffArt` (map, path, pin, card), `AlertsHeroArt` (bell and a notification), `NormsArt` (a seal with a check) |

Rules:

- **Core drawings** (category and empty states): near-black outlines at `STROKE` (1.8 units, about 1.75pt), warm ivory fills, Cardinal and Palo Alto green as the only accents. Colors come from `useIllustrationPalette()` in `palette.ts`, which adapts them for dark mode. Never hard-code a color in a Core drawing.
- **Empty-state drawings** share one frame: a 168 by 120 view box, a soft round ground (`accentSoft`, or `greenSoft` when the meaning is done or place), one object tilted a few degrees, one sparkle and one dot. Each object names what belongs on the empty screen.
- **Expressive drawings**: thick ink outlines (4 units), ivory cards tilted a few degrees, a disc a step lighter than the page's ground, and `glow` sparkles. Colors are fixed because the grounds are the same in both modes.
- Simple objects only. No people, faces, mascots or campus landmarks.
- One illustration per screen at most, and never on a screen that already has photos to show.

---

## 9. Photography and listing cards

### Listing card (Implemented, `ListingCard.tsx`)

- Photo at a 4:5 portrait ratio, radius 12, filling the card width, cropped to cover. Square, landscape and small photos are center-cropped; low-resolution photos stay soft rather than being stretched with effects.
- With no photo: the category drawing on the category tint, chosen by `listingVisual(tags)`.
- Top right: save bookmark on a white circle, or a `corner` control. "Yours" ink badge on the owner's items.
- StatusPill on the photo only when the item is Reserved or Sold. Sold photos are dimmed to 55%.
- Below the photo, no container: price (`typography.price`), then name (`listingTitle`), then one `caption` detail line from `cardDetail()` in `src/lib/listing-display.ts`.

### Other photo treatments (Implemented)

- **Listing page** (`app/item-detail.tsx`, `ListingPhotoGallery.tsx`): full-width gallery with a count; without photos, the category drawing and "No photos yet". Buyers see a reserved or sold notice instead of a status pill.
- **Thumbnails** (`ListingThumb`): every row about a listing shows its photo: offers, purchases, alerts, map spots, My listings, the offer sheet.
- **Collections** (`PhotoCollage`): collection tiles on Me and Saved are collages of up to four photos. `summarizeCollections()` in `src/lib/collections.ts` returns `coverPaths` for this.
- **Storefront cover** (`app/seller.tsx`): up to three photos of what the seller has for sale, side by side, with the avatar overlapping the bottom edge on a background-colored ring. The name and stats sit below the cover on the plain background, never on the photos.
- **Map** (`LivePickupMap.tsx`): the selected spot's items as a horizontal row of photo cards; other spots show stacked thumbnails.

### Photography guidance

- Photos are user-supplied. Never add filters, tints, gradients or text overlays to them.
- Text never sits on a photo. User photos can be any color, so a scrim or shadow would be needed to keep text legible, and those are not part of the system. Move the text off the photo instead; only round controls and small badges with their own fill may overlap one.
- Controls placed over a photo use a white circle with a soft shadow so they stay legible on any image.
- **Proposed:** in-app tips when listing (good light, plain background, one item per photo). Not built.

---

## 10. Navigation

Implemented:

- **Bottom tabs** (`app/(tabs)/_layout.tsx`): Browse, Map, Me. Outline icons, filled and Cardinal when focused.
- **Browse and Me** start with `SelliHeader`. Offers, Alerts and Settings open from its icons. Map starts directly with search so the map has more space.
- **Pushed screens** (listing, seller, offers, offer, alerts, saved, collection, settings, edit profile) use `ScreenHeader` with a back chevron.
- **Switching views inside a screen** uses `Segmented` (Me: Listings, Collections, Purchases; Offers: Buying, Selling).
- **Selling** starts from the compact "+ Sell" beside "Discover" and from "New listing" on Me.
- **Browse** keeps search, filters and category circles sticky while the grid scrolls.
- **Map**: the map fills the safe area; a round search field and pill controls float on it; the list is a bottom bar that drags or taps open. Tapping a numbered pin opens the items from every pickup spot at those coordinates.
- **Sheets** (filters, contact seller, make offer, report) slide up with 24pt top corners over a `backdrop`.
- **Modal flows** (onboarding, new listing, pickup location, the deal moment) close with an X or Cancel, not a back arrow.
- **After a deal is made**, the offer page leads with how to reach the other person (Text, Call, Email, whichever they have shared), then the deal progress, pickup spot, payment and checklists.

---

## 11. Empty states

Implemented in `EmptyState.tsx`: one illustration, a `heading` title with no trailing period, one sentence, and at most one compact button. No box around it.

| Screen | Drawing | Action |
|---|---|---|
| Browse, no listings | `PriceTagsArt` | Sell something |
| Browse, no matches | `SearchArt` | Clear filters |
| Offers, none yet or signed out | `PriceTagsArt` | Find something, Sell something, or Sign in |
| Purchases, none yet or signed out | `PurchasesArt` | See your offers, or Sign in |
| Item alerts, none yet | `AlertsArt` | Sign in, when signed out |
| Collections strip, Saved, a collection | `CollectionsArt` | Browse listings |
| My listings, a seller with nothing listed | `ListingsArt` | (none) |
| Map, no spots or no matches | `PickupArt` | (none) |
| Pickup location search, before searching | `PickupArt` | (intro only) |

Rules:

- Say what is empty and what the person can do next, in plain terms.
- Offer an action only when there is a real next step.
- Reuse a drawing from the table before drawing a new one; a new one must follow the frame in section 8.

---

## 12. Onboarding

Implemented in `src/app/onboarding.tsx`, shown after sign-up and replayable from Me ("Welcome tour & community norms").

- Four full-bleed Expressive pages: **Welcome** on Cardinal (`WelcomeArt`), **How it works** on green (`HandoffArt`), **Item alerts** on burgundy (`AlertsHeroArt`), **Community norms** on charcoal (`NormsArt`).
- The ground blends from one color to the next as you swipe; with Reduce Motion it switches at once.
- Each page: inverse wordmark and Skip or Close; large drawing; `glow` eyebrow; `display` headline of two short lines; one or two sentences in `onGroundSoft`.
- Supporting points are white icons with short text, no tiles. "How it works" shows its three steps side by side.
- The norms page keeps every rule word for word (meet in public, be honest, show up or speak up, no illegal items, pay at handoff) and the agreement checkbox, which fills white with ground-colored text when checked. "Start using Selli" stays disabled until it is checked.
- Footer: page dots, a white-outlined back button, and the white primary button with ground-colored text.

---

## 12a. Sign-in and registration

Implemented in `src/components/AuthForm.tsx` (both screens) and `src/components/AuthHero.tsx`. Authentication is an application of Selli Expressive, not of Core: it never falls back to the white or near-black Core backgrounds.

- **Ground:** one solid, full-bleed color behind everything, with no panel, card or gradient: Cardinal `#8C1515` in light mode, deep burgundy `#682D37` in dark mode. Light status bar in both.
- **Palette** (`authColors` in `src/theme.ts`): ivory `#F8F2E7` for the wordmark, labels, input text and the primary button; blush `#F6DADA` for supporting copy and the eyebrow; warm `#EBC0A4` for the wordmark dot, the error outline and text selection. Inputs use ivory at 8% as a fill, an ivory outline at 55% (3:1 or better), and blush placeholders. Contrast is tested in `tests/appearance.test.mjs`.
- **Hero** (`AuthHero`): an oversized left-aligned `Wordmark` (tracking about -0.07 of its size) with a small flat ivory price tag holding a ground-colored "$", turned 16° near its upper right, and a spaced uppercase label below ("WELCOME BACK." or "LET'S GET YOU STARTED."). It is drawn from a 200 by 120 grid and scales to the screen width; it shrinks on short phones and while the keyboard is open. Nothing else is added to it.
- **Layout:** 20pt side padding for the hero; everything below it is inset to line up with the left edge of the wordmark (about 36pt on a 390pt phone, never less than 28), all left-aligned to one edge except the switch link, which is centered.
- **Content:** on registration, one line of supporting copy (sign-in has none and keeps the same space between the hero and the fields), then Email and Password fields with visible labels (placeholders "you@stanford.edu" and "Your password"; on registration "Create a password" with "At least 6 characters." as a hint, plus Confirm password), a show or hide password control, an ivory primary button with an arrow, an "or" divider, an outlined "Explore as guest" button (its accessibility hint explains that guests see sample items and nothing is saved), and the switch link ("New here? Create an account").
- **States:** a focused field gets a solid ivory outline; a field named in an error gets a 2pt warm outline; errors and confirmations appear above the fields in a translucent ivory box with an icon and are announced to screen readers; the primary button shows a spinner while working.

## 13. Motion and accessibility

Implemented in `src/providers/AccessibilityProvider.tsx`, `src/lib/accessibility.ts` and `src/lib/haptics.ts`. See also the Accessibility section of `README.md`.

- **Reduce Motion:** follows the phone setting unless overridden in Settings. Screens and sheets fade instead of sliding, the map jumps instead of gliding, and onboarding drawings and grounds stop moving. Read `reduceMotion` for any new animation.
- **Motion character:** short and functional. Fades, slides and gentle parallax that explain where something came from. No bouncing, looping or decorative animation.
- **Haptics:** `tapFeedback()` for small confirmations, `successFeedback()` for completed actions.
- **Screen readers:** every control has a role and label; states are set (Chip and Segmented set selected or checked). Visual summaries get a spoken equivalent (`DealProgress` reads "2 of 4 steps done"). Decorative drawings and covers are hidden from screen readers.
- **Contrast:** 4.5:1 for text, 3:1 for control outlines, tested in both modes. Text inputs keep their `borderStrong` outline; only the search field, which has an icon, goes without one.
- **Touch targets:** 44pt minimum, using `hitSlop` when the visible element is smaller.
- **Text size:** layouts must survive large Dynamic Type sizes. Allow wrapping; truncate only secondary lines.

---

## 14. Voice and copy

- Plain, warm and brief. Write like a capable student, not a brand.
- Sentence case everywhere. Uppercase only through the `eyebrow` style.
- Titles have no trailing period, except Expressive display headlines, which use one for rhythm ("Good finds. Right on campus.").
- Prefer specific verbs on buttons: "Make an offer", "Add how buyers can pay", "Sign in".
- One sentence of explanation is usually enough. Move longer explanations into hints, accessibility hints or help screens.
- No exclamation marks in interface text (a greeting like "Hi Sam!" is the exception), no "Oops", no "Yay", no emoji.
- Prices: "$15", and "Free" rather than "$0".
- Campus references are welcome; official university language is not.

---

## 15. Appropriate and inappropriate treatments

| Appropriate | Inappropriate |
|---|---|
| Near-black primary button | Cardinal-filled primary button |
| Cardinal text link, 2pt selection ring, small count badge | Cardinal backgrounds on panels, cards or "preferred" options |
| Price and name sitting directly under the photo | Each card's text wrapped in a bordered box |
| An eyebrow label and hairline-divided rows | A bordered card around every group of settings |
| A thumbnail on every row about a listing | Text-only rows for offers, purchases and alerts |
| Collection collage of the items inside | A generic folder icon on a colored square |
| Four-bar deal progress plus "Your step" | A paragraph describing which steps are done |
| One-line guest strip with a Sign in link | A multi-line colored banner repeated on every screen |
| `Chip` and `Segmented` | A screen-specific chip or tab style |
| Status shown only when it is the exception | An "Available" badge on every card |
| Illustration, short title, one sentence, one action | Gray box with an icon and a paragraph |
| Category drawing on its tint when there is no photo | Stock photos or a generic gray image icon |
| Expressive grounds for onboarding and celebrations | Expressive grounds on browsing or transactional screens |
| The `Wordmark` component | Typed text, script fonts or images of the logo |

---

## 16. Visual testing

Photography is central to Selli, so screens must be reviewed with real photos and populated states, not only with illustrated fallbacks.

### Fixture build (Implemented, development only)

Run `npm run start:fixtures` (or set `EXPO_PUBLIC_UI_FIXTURES=1`), then choose **Continue as guest**. Guest preview then shows:

- 18 listings with real product photos in mixed styles: room shots, white-background product shots, phone-style cut-outs, a small wide photo (Denim jacket), a low-resolution landscape (Canvas sneakers), and one listing with no photo (Mini fridge).
- Three sellers with several listings each, for storefronts.
- Saved items and three collections, for collages.
- Offers in every state from both sides: countered (your turn), pending, accepted with steps half done, completed, declined; with history.
- An active purchase and a past one.
- Three item alerts, two with current matches.

How it works: `src/lib/preview-data.ts` requires `src/dev/ui-fixtures.ts` only when the flag is set, written inline so production bundles drop the file and its photos. Photos are in `assets/dev-fixtures/` (sources and license in its README). Nothing is written to Supabase or shown in the live marketplace. Actions that would change data (send an offer, remove a save, delete an alert) ask the guest to sign in, as the regular preview does.

### What still needs a device

- **Map tiles and pins** render only in a native development build (MapLibre) or the WebView map, not in the web preview. Check the Map tab in the iOS simulator or on a phone with `npm run start:fixtures`.
- **Native-only behavior:** sheet drag gestures, keyboard accessory bars, haptics, VoiceOver and TalkBack, Dynamic Type at the largest sizes, and the payment, mail and maps deep links.
- **Signed-in-only states** that the fixtures do not cover: editing a listing with photos, the "Buyers can't reach you yet" nudge, the push-notification permission notice on Alerts, and account settings.

---

## 17. Where things live

| What | Location |
|---|---|
| Color, spacing, type, radius and size tokens | `src/theme.ts` |
| Theme context, `useTheme`, `useThemedStyles` | `src/providers/ThemeProvider.tsx` |
| Appearance preference storage | `src/lib/appearance.ts` |
| Font files and license | `assets/fonts/` |
| Font loading and splash screen | `src/app/_layout.tsx` |
| Brand `Text` and `TextInput` | `src/components/Typography.tsx` |
| Buttons, fields, errors, loader | `src/components/ui.tsx` |
| Chip, Segmented, ListingThumb, PhotoCollage, DealProgress | `src/components/` |
| Other shared components | `src/components/` (see section 7) |
| Illustrations and illustration palette | `src/components/illustrations/` |
| Category to drawing and tint mapping | `src/lib/categories.ts` |
| Card detail and time formatting | `src/lib/listing-display.ts` |
| Collection covers | `src/lib/collections.ts` (`summarizeCollections`) |
| Offer thumbnails and viewer | `src/providers/OffersProvider.tsx` |
| Onboarding | `src/app/onboarding.tsx` |
| Development fixtures | `src/dev/ui-fixtures.ts`, `assets/dev-fixtures/` |
| Accessibility preferences and announcements | `src/providers/AccessibilityProvider.tsx`, `src/lib/accessibility.ts` |
| Haptics | `src/lib/haptics.ts` |
| Contrast tests | `tests/appearance.test.mjs` |

---

## 18. Building something new

1. Reuse an existing component from section 7. If one is close, extend it with a prop rather than copying it.
2. Build styles with `const makeStyles = (colors: Colors) => StyleSheet.create({...})` and `useThemedStyles(makeStyles)`, so the screen works in light and dark mode.
3. Take every color, size, space and radius from `src/theme.ts`.
4. Import `Text` and `TextInput` from `components/Typography`.
5. Show a thumbnail or drawing wherever a row is about a listing, and an `EmptyState` wherever a list can be empty.
6. Check the screen with `npm run start:fixtures`, in light and dark mode, with a large text size and with Reduce Motion on.
7. If you add a new text and background pair, add it to `tests/appearance.test.mjs`.
8. If you add a new token, shared component or pattern, document it here.
