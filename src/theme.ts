// Shared look for every screen. Use these instead of one-off values so screens stay consistent.
// Text colors meet WCAG AA (4.5:1) on white; see README → Accessibility.

export const colors = {
  text: "#111111",
  /** The same near-black as text, for dark fills, outlines and icons. */
  ink: "#111111",
  textSecondary: "#5C5C5C",
  /** Placeholders, hints, chevrons. 5.7:1 on white and 4.9:1 on the lightest greys (#EDEDED and up). */
  textMuted: "#666666",
  background: "#FFFFFF",
  surfaceMuted: "#F7F7F7",
  border: "#E0E0E0",
  /** Borders that outline a control (inputs, chips, outline buttons): 3:1 on white for WCAG 1.4.11. */
  borderStrong: "#949494",
  /** Selli blue: primary buttons, selected chips and tabs. 6.1:1 with white text. */
  primary: "#1F5FBF",
  onPrimary: "#FFFFFF",
  danger: "#B42318",
  dangerSurface: "#FEF3F2",
  dangerBorder: "#FECDCA",
  /** One green for success text, badges, and icons (passes on white and on successSurface). */
  success: "#1E6B37",
  successSurface: "#E8F5EC",
  accent: "#1F5FBF",
  accentSurface: "#EAF1FD",
} as const;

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
