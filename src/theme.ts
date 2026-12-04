// Shared look for every screen. Use these instead of one-off values so screens stay consistent.
// Text colors meet WCAG AA (4.5:1) on their backgrounds in both light and dark mode; see README → Accessibility.

/** Every color token, in light and dark versions. Screens read the current set from useTheme(). */
export type Colors = { [K in keyof typeof lightColors]: string };

export const lightColors = {
  text: "#111111",
  /** Body copy a step softer than text: descriptions, notes. */
  textBody: "#3D3D3D",
  textSecondary: "#5C5C5C",
  /** Placeholders, hints, chevrons. 5.7:1 on white and 4.9:1 on the lightest greys (#EDEDED and up). */
  textMuted: "#666666",
  background: "#FFFFFF",
  surfaceMuted: "#F7F7F7",
  /** Photo placeholders, sold labels, stronger grey fills. */
  surfaceStrong: "#EDEDED",
  /** Warm grey behind listing icons when there's no photo. */
  placeholder: "#F4F3F0",
  /** The chosen option in a grey segmented control (Me, Offers). */
  selectedFill: "#E3E3E3",
  border: "#E0E0E0",
  /** Borders that outline a control (inputs, chips, outline buttons): 3:1 on white for WCAG 1.4.11. */
  borderStrong: "#949494",
  /** Selli blue: primary buttons, selected chips and tabs. 6.1:1 with white text. */
  primary: "#1F5FBF",
  onPrimary: "#FFFFFF",
  /** Blue used as text or an icon on the page background (links, "your turn"). */
  link: "#1F5FBF",
  /** Near-black fills (badges, map pins, dark buttons) and the text that sits on them. */
  ink: "#111111",
  onInk: "#FFFFFF",
  danger: "#B42318",
  /** Red behind white text (destructive buttons). */
  dangerFill: "#B42318",
  dangerSurface: "#FEF3F2",
  dangerBorder: "#FECDCA",
  /** One green for success text, badges, and icons (passes on white and on successSurface). */
  success: "#1E6B37",
  successFill: "#1E6B37",
  successSurface: "#E8F5EC",
  warning: "#7A4F00",
  warningSurface: "#FFF3DC",
  accent: "#1F5FBF",
  accentSurface: "#EAF1FD",
  /** Shown behind the map while tiles load. */
  mapBackground: "#EDF0E9",
  /** Translucent fill for controls that float over photos and the map. */
  overlay: "rgba(255,255,255,0.92)",
  /** Dimmed backdrop behind sheets and dialogs. */
  backdrop: "rgba(0,0,0,0.35)",
};

/** Dark versions. Text pairs are checked at 4.5:1 or more on background and surfaceMuted. */
export const darkColors: Colors = {
  text: "#F2F2F7",
  textBody: "#D1D1D6",
  textSecondary: "#AEAEB2",
  textMuted: "#98989F",
  background: "#121214",
  surfaceMuted: "#1C1C1E",
  surfaceStrong: "#2C2C2E",
  placeholder: "#232325",
  selectedFill: "#3A3A3C",
  border: "#2C2C2E",
  borderStrong: "#76767C",
  primary: "#2F6FDB",
  onPrimary: "#FFFFFF",
  link: "#6EA0F5",
  ink: "#F2F2F7",
  onInk: "#111111",
  danger: "#FF7A70",
  dangerFill: "#C93B36",
  dangerSurface: "#3A1715",
  dangerBorder: "#6B2A26",
  success: "#5BC27D",
  successFill: "#1F7A43",
  successSurface: "#14301F",
  warning: "#F0B44C",
  warningSurface: "#33250C",
  accent: "#2F6FDB",
  accentSurface: "#16233D",
  mapBackground: "#1E2420",
  overlay: "rgba(28,28,30,0.92)",
  backdrop: "rgba(0,0,0,0.6)",
};

/**
 * Light colors, for code outside React (tests, helpers). Screens and components
 * should use `useTheme().colors` so they follow light and dark mode.
 */
export const colors = lightColors;

export const radius = {
  sm: 8,
  /** Buttons, inputs, cards. */
  md: 12,
  lg: 16,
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
