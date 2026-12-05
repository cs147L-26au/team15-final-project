// Shared look for every screen. Use these instead of one-off values so screens stay consistent.
// Text colors meet WCAG AA (4.5:1) on their backgrounds in both light and dark mode; see README → Accessibility.

/** Every color token, in light and dark versions. Screens read the current set from useTheme(). */
export type Colors = { [K in keyof typeof lightColors]: string };

export const lightColors = {
  /** Ink: headlines, prices, body text. */
  text: "#171717",
  /** Body copy a step softer than text: descriptions, notes. */
  textBody: "#3A3735",
  textSecondary: "#666666",
  /** Placeholders, hints, chevrons. 5.8:1 on white and 5.3:1 on the warm greys. */
  textMuted: "#625D58",
  background: "#FFFFFF",
  /** Warm neutral: search fields, grouped rows, quiet panels. */
  surfaceMuted: "#F4F2EF",
  /** A step deeper: sold labels, pressed states. */
  surfaceStrong: "#EBE7E2",
  /** Behind listing illustrations when there's no photo. */
  placeholder: "#F4F2EF",
  /** The chosen option in a neutral segmented control. */
  selectedFill: "#E7E3DE",
  border: "#E5E2DF",
  /** Borders that outline a control (inputs, outline buttons): 3:1 on white for WCAG 1.4.11. */
  borderStrong: "#878079",
  /** Primary actions are near-black, not a brand color. */
  primary: "#171717",
  onPrimary: "#FFFFFF",
  /** Cardinal as text or an icon: links, selected tabs and categories, small highlights. */
  link: "#8C1515",
  /** Near-black fills (badges, map pins, dark buttons) and the text that sits on them. */
  ink: "#171717",
  onInk: "#FFFFFF",
  danger: "#B42318",
  /** Red behind white text (destructive buttons). */
  dangerFill: "#B42318",
  /** Text on dangerFill and successFill: white in both modes. */
  onFill: "#FFFFFF",
  dangerSurface: "#FEF3F2",
  dangerBorder: "#FECDCA",
  /** Palo Alto green: completed and positive states, free items. */
  success: "#175E54",
  successFill: "#175E54",
  successSurface: "#E3EBE1",
  /** Pending and on-hold states. */
  warning: "#7A4F00",
  warningSurface: "#FFF3DC",
  /** Cardinal, used sparingly: about 5% of an ordinary screen. */
  accent: "#8C1515",
  accentSurface: "#F6E5E5",
  /** Warm ivory: illustration fills and soft brand panels. */
  ivory: "#F8F2E7",
  /** Shown behind the map while tiles load. */
  mapBackground: "#EEEDE7",
  /** Translucent fill for controls that float over photos and the map. */
  overlay: "rgba(255,255,255,0.92)",
  /** Dimmed backdrop behind sheets and dialogs. */
  backdrop: "rgba(0,0,0,0.35)",
};

/**
 * Dark versions: layered warm near-blacks rather than an inverted palette, a lighter
 * Cardinal for links and selection, and light primary buttons. Text pairs are checked
 * at 4.5:1 or more on background and surfaceMuted (tests/appearance.test.mjs).
 */
export const darkColors: Colors = {
  text: "#F5F1EC",
  textBody: "#DCD5CE",
  textSecondary: "#B3ACA5",
  textMuted: "#A39C95",
  background: "#141210",
  surfaceMuted: "#1F1C19",
  surfaceStrong: "#2B2724",
  placeholder: "#24201D",
  selectedFill: "#36312D",
  border: "#2F2A26",
  borderStrong: "#7D766F",
  primary: "#F5F1EC",
  onPrimary: "#171717",
  link: "#F29A94",
  ink: "#F5F1EC",
  onInk: "#171717",
  danger: "#FF8A80",
  dangerFill: "#C2362E",
  onFill: "#FFFFFF",
  dangerSurface: "#3A1715",
  dangerBorder: "#6B2A26",
  success: "#7CC9B5",
  successFill: "#1E7568",
  successSurface: "#15302B",
  warning: "#F0B44C",
  warningSurface: "#33250C",
  accent: "#F29A94",
  accentSurface: "#3A1C1C",
  ivory: "#2A2521",
  mapBackground: "#1F1D1A",
  overlay: "rgba(31,28,25,0.92)",
  backdrop: "rgba(0,0,0,0.6)",
};

/**
 * Selli Expressive: deep, saturated grounds for onboarding and brand moments.
 * The same in light and dark mode. Text and controls on them are white or ivory.
 */
export const expressive = {
  cardinal: "#8C1515",
  green: "#175E54",
  charcoal: "#292624",
  burgundy: "#682D37",
  ivory: "#F8F2E7",
  /** Text on an Expressive ground. */
  onGround: "#FFFFFF",
  /** Secondary text on an Expressive ground: ivory at 80%. */
  onGroundSoft: "rgba(248,242,231,0.82)",
  /** Highlights in Expressive illustrations (sparkles, tag strings). */
  glow: "#F2C6A0",
} as const;

/**
 * Sign-in and registration: Selli Expressive on one solid ground. Cardinal in light
 * mode, deep burgundy in dark mode; ivory text and buttons, blush secondary text.
 * Contrast is checked in tests/appearance.test.mjs.
 */
export const authColors = {
  light: { ground: "#8C1515" },
  dark: { ground: "#682D37" },
  /** Wordmark, headings, input text, the primary button. */
  text: "#F8F2E7",
  /** Supporting copy, the eyebrow, "New here?". */
  soft: "#F6DADA",
  /** The wordmark's dot. */
  dot: "#EBC0A4",
  /** Input fill: ivory at 8%. */
  inputFill: "rgba(248,242,231,0.08)",
  /** Input outline: ivory at 55%, at least 3:1 on both grounds. */
  inputBorder: "rgba(248,242,231,0.55)",
  /** Outline of a focused input. */
  inputFocus: "#F8F2E7",
  /** Placeholder: blush at 85%, about 4.8:1 on the input fill. */
  placeholder: "rgba(246,218,218,0.85)",
  /** Divider lines and the guest button outline. */
  line: "rgba(248,242,231,0.35)",
  guestBorder: "rgba(248,242,231,0.6)",
  /** Behind error and confirmation messages. */
  messageFill: "rgba(248,242,231,0.12)",
} as const;

/** Soft backgrounds behind category illustrations. Light and dark versions. */
export const categoryTints = {
  light: {
    dorm: "#EFE5D6",
    style: "#F3DFE1",
    tech: "#E5E8EC",
    free: "#E3EBE1",
    transport: "#F3EBCF",
    neutral: "#F4F2EF",
  },
  dark: {
    dorm: "#2E271E",
    style: "#33242A",
    tech: "#23272D",
    free: "#1D2A25",
    transport: "#2F2A1B",
    neutral: "#24201D",
  },
} as const;
export type CategoryTint = keyof typeof categoryTints.light;

export const colors = lightColors;

/** Space on a 4pt grid. */
export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  /** Left and right padding on every screen. */
  screen: 20,
  /** Gap between listing cards. */
  grid: 12,
} as const;

/** Plus Jakarta Sans, one family per weight (see assets/fonts). Loaded in app/_layout.tsx. */
export const fonts = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
} as const;

/**
 * The type scale. Spread a variant into a text style: `{ ...typography.price, color: colors.text }`.
 * Weights map to the right font file automatically (components/Typography.tsx).
 */
export const typography = {
  /** Expressive headlines (onboarding, brand moments). */
  display: { fontSize: 38, lineHeight: 42, fontWeight: "800", letterSpacing: -1 },
  /** Page titles. */
  title: { fontSize: 28, lineHeight: 34, fontWeight: "800", letterSpacing: -0.6 },
  /** Section headings. */
  heading: { fontSize: 20, lineHeight: 26, fontWeight: "700", letterSpacing: -0.3 },
  /** Prices on cards and listing pages. */
  price: { fontSize: 17, lineHeight: 22, fontWeight: "800", letterSpacing: -0.2 },
  priceLarge: { fontSize: 24, lineHeight: 30, fontWeight: "800", letterSpacing: -0.5 },
  /** Listing names on cards. */
  listingTitle: { fontSize: 14, lineHeight: 19, fontWeight: "500" },
  body: { fontSize: 15, lineHeight: 22, fontWeight: "400" },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: "600" },
  /** Supporting information. */
  caption: { fontSize: 13, lineHeight: 18, fontWeight: "400" },
  /** Small labels under icons and on chips. */
  label: { fontSize: 12, lineHeight: 16, fontWeight: "600" },
  /** Eyebrows above headlines. The only place text is uppercase. */
  eyebrow: { fontSize: 11.5, lineHeight: 14, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" },
} as const;

export const radius = {
  sm: 8,
  /** Buttons, inputs, photos. */
  md: 12,
  /** Cards. */
  lg: 16,
  /** Top corners of bottom sheets. */
  sheet: 24,
  pill: 999,
} as const;

export const fontSize = {
  /** Tab and full-screen titles. */
  largeTitle: 28,
  /** Top bar titles and section headings. */
  title: 17,
  body: 15,
  callout: 14,
  caption: 13,
  footnote: 12,
} as const;

export const size = {
  /** Main call-to-action buttons. */
  button: 50,
  /** Smallest tap target. */
  touch: 44,
} as const;
