import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../providers/AuthProvider";

export default function SavedItemsScreen() {
  const { isGuest, user } = useAuth();

  if (!user) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.content}>
        {/* Same header pattern as Settings so pages opened from Me feel alike. */}
        <View style={styles.navBar}>
          <TouchableOpacity
            accessibilityLabel="Back"
            accessibilityRole="button"
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={22} color="#111111" />
          </TouchableOpacity>
          <Text accessibilityRole="header" style={styles.navTitle}>Saved items</Text>
        </View>

        <View style={styles.emptyState}>
          <View style={styles.iconCircle}>
            <Ionicons name="bookmark" size={30} color="#3B4E8A" />
          </View>
          <Text style={styles.emptyTitle}>Saved items are coming soon</Text>
          <Text style={styles.emptyText}>
            Soon you'll be able to bookmark listings you like and find them here later.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.navigate("/(tabs)")}
            style={styles.browseButton}
          >
            <Text style={styles.browseText}>Browse listings</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { backgroundColor: "#FFFFFF", flex: 1 },
  content: { flex: 1, padding: 20 },
  navBar: { alignItems: "center", flexDirection: "row", gap: 8, height: 44, marginBottom: 8 },
  backBtn: { alignItems: "flex-start", height: 44, justifyContent: "center", width: 44 },
  navTitle: { color: "#111111", fontSize: 17, fontWeight: "600" },
  emptyState: { alignItems: "center", flex: 1, gap: 10, justifyContent: "center", paddingBottom: 80 },
  iconCircle: {
    alignItems: "center",
    backgroundColor: "#E6E9F4",
    borderRadius: 28,
    height: 72,
    justifyContent: "center",
    marginBottom: 6,
    width: 72,
  },
  emptyTitle: { color: "#111111", fontSize: 18, fontWeight: "700", textAlign: "center" },
  emptyText: { color: "#5C5C5C", fontSize: 14, lineHeight: 21, maxWidth: 280, textAlign: "center" },
  browseButton: {
    alignItems: "center",
    borderColor: "#111111",
    borderRadius: 18,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    marginTop: 8,
    paddingHorizontal: 18,
  },
  browseText: { color: "#111111", fontSize: 14, fontWeight: "600" },
});
