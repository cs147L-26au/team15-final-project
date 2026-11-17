import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useAuth } from "../providers/AuthProvider";

export default function GuestPreviewBanner() {
  const { exitGuest, isGuest } = useAuth();

  if (!isGuest) return null;

  async function openSignIn() {
    await exitGuest();
    router.replace("/sign-in");
  }

  return (
    <View accessibilityRole="summary" style={styles.banner}>
      <View style={styles.copy}>
        <Text style={styles.title}>Guest preview</Text>
        <Text style={styles.description}>Explore the prototype. Sign in to save your work.</Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={() => void openSignIn()}
        style={styles.signInButton}
      >
        <Text style={styles.signInText}>Sign in</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: "center",
    backgroundColor: "#F7F7F7",
    borderColor: "#E0E0E0",
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 12,
  },
  copy: { flex: 1, gap: 2 },
  title: { color: "#111111", fontSize: 13, fontWeight: "600" },
  description: { color: "#5C5C5C", fontSize: 12, lineHeight: 17 },
  signInButton: {
    alignItems: "center",
    borderColor: "#111111",
    borderRadius: 16,
    borderWidth: 1,
    height: 32,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  signInText: { color: "#111111", fontSize: 13, fontWeight: "600" },
});
