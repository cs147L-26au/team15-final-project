import { useTheme } from "../../providers/ThemeProvider";

/**
 * Colors for Selli illustrations: near-black outlines, warm ivory fills, Cardinal
 * and Palo Alto green accents. In dark mode the outlines turn light so drawings
 * stay readable on dark surfaces.
 */
export function useIllustrationPalette() {
  const { colors, scheme } = useTheme();
  const dark = scheme === "dark";
  return {
    stroke: colors.text,
    fill: dark ? "#3A332D" : "#FFFDF8",
    accent: dark ? "#E0716A" : "#8C1515",
    accentSoft: dark ? "#4A2626" : "#F3D6D3",
    green: dark ? "#6FB9A8" : "#175E54",
    greenSoft: dark ? "#22403A" : "#CFDFD6",
    wood: dark ? "#A9825E" : "#9A6B45",
  };
}
export type IllustrationPalette = ReturnType<typeof useIllustrationPalette>;

/** Outline width, in each drawing's own units, chosen to render at about 1.75pt. */
export const STROKE = 1.8;
