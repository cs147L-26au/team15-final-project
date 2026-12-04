import { Image, StyleSheet, View } from "react-native";
import { Text } from "./Typography";
import type { Colors } from "../theme";
import { useThemedStyles } from "../providers/ThemeProvider";

type AvatarProps = {
  name?: string | null;
  size?: number;
  uri?: string | null;
};

function initialsFor(name?: string | null) {
  const parts = (name ?? "").trim().split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters = parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[1][0];
  return letters.toUpperCase();
}

export default function Avatar({ name, size = 96, uri }: AvatarProps) {
  const styles = useThemedStyles(makeStyles);
  const shape = { borderRadius: size / 2, height: size, width: size };

  if (uri) {
    return (
      <Image
        accessibilityLabel={name ? `${name}'s profile photo` : "Profile photo"}
        source={{ uri }}
        style={[styles.base, shape]}
      />
    );
  }

  return (
    <View accessibilityLabel={name ? `${name}'s avatar` : "Avatar"} style={[styles.base, shape]}>
      <Text style={[styles.initials, { fontSize: size * 0.36 }]}>{initialsFor(name)}</Text>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  base: { alignItems: "center", backgroundColor: colors.surfaceStrong, justifyContent: "center" },
  initials: { color: colors.textBody, fontWeight: "600" },
});
