import { View } from "react-native";

import { useTheme } from "../providers/ThemeProvider";
import { expressive } from "../theme";
import { Text } from "./Typography";

type Props = {
  /** Font size of the letters. The header uses 26; Expressive screens use about 22. */
  size?: number;
  /** "core" on white or dark Core surfaces; "inverse" on Expressive grounds. */
  tone?: "core" | "inverse";
};

/** The Selli wordmark: "selli." in heavy lowercase with a Cardinal dot. */
export default function Wordmark({ size = 26, tone = "core" }: Props) {
  const { colors } = useTheme();
  const letters = tone === "inverse" ? expressive.onGround : colors.text;
  // Cardinal on Core; on deep Expressive grounds a warm highlight keeps the dot visible.
  const dot = tone === "inverse" ? expressive.glow : colors.accent;
  return (
    <View accessibilityLabel="Selli" accessibilityRole="header" accessible>
      <Text
        allowFontScaling={false}
        style={{ color: letters, fontSize: size, fontWeight: "800", letterSpacing: -size * 0.045, lineHeight: size * 1.15 }}
      >
        selli<Text style={{ color: dot, fontWeight: "800" }}>.</Text>
      </Text>
    </View>
  );
}
