import { Image, StyleSheet, Text, View } from "react-native";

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

const styles = StyleSheet.create({
  base: { alignItems: "center", backgroundColor: "#EDEDED", justifyContent: "center" },
  initials: { color: "#3D3D3D", fontWeight: "600" },
});
