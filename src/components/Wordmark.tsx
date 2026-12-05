import { View } from "react-native";

import { useTheme } from "../providers/ThemeProvider";
import { expressive } from "../theme";
import { Text } from "./Typography";

type Props = {
  /** Font size of the letters. The header uses 26; Expressive screens use about 22. */
  size?: number;
  /** "core" on white or dark Core surfaces; "inverse" on Expressive grounds. */
  tone?: "core" | "inverse";
  /** Overrides for screens with their own palette (sign-in uses ivory and a warm dot). */
  color?: string;
  dotColor?: string;
  /** Letter spacing as a share of the size. Default -0.045; the oversized sign-in hero is tighter. */
  tracking?: number;
};

/** The Selli wordmark: "selli." in heavy lowercase with a Cardinal dot. */
export default function Wordmark({ size = 26, tone = "core", color, dotColor, tracking = -0.045 }: Props) {
  const { colors } = useTheme();
  const letters = color ?? (tone === "inverse" ? expressive.onGround : colors.text);
  // Cardinal on Core; on deep Expressive grounds a warm highlight keeps the dot visible.
  const dot = dotColor ?? (tone === "inverse" ? expressive.glow : colors.accent);
  const letterStyle = { fontSize: size, fontWeight: "800" as const, letterSpacing: size * tracking, lineHeight: size * 1.15 };
  return (
    <View accessibilityLabel="Selli" accessibilityRole="header" accessible style={{ flexDirection: "row" }}>
      <Text allowFontScaling={false} style={[letterStyle, { color: letters }]}>selli</Text>
      {/* A separate glyph so the dot can tuck in against the "i" at any size. */}
      <Text allowFontScaling={false} style={[letterStyle, { color: dot, marginLeft: -size * 0.05 }]}>.</Text>
    </View>
  );
}
