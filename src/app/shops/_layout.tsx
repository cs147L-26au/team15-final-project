import { Ionicons } from "@expo/vector-icons";
import { Redirect, Stack } from "expo-router";
import { StyleSheet, Text, TouchableOpacity } from "react-native";

import { FullScreenLoader } from "../../components/ui";
import { goBack as goBackSafely } from "../../lib/navigation";
import { useAuth } from "../../providers/AuthProvider";

// Shop pages are the first screen in this nested stack, so the default header
// has nothing to go back to. Return to whatever opened the shop instead.
function goBack() {
  goBackSafely("/(tabs)/profile");
}

function BackButton() {
  return (
    <TouchableOpacity
      accessibilityLabel="Back"
      accessibilityRole="button"
      hitSlop={8}
      onPress={goBack}
      style={styles.backButton}
    >
      <Ionicons name="chevron-back" size={24} color="#111111" />
      <Text style={styles.backText}>Back</Text>
    </TouchableOpacity>
  );
}

export default function ShopsLayout() {
  const { isGuest, isLoading, session } = useAuth();

  if (isLoading) {
    return <FullScreenLoader label="Loading your shops…" />;
  }
  if (!session) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }

  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: "#faf9fc" },
        headerBackTitle: "Back",
        headerLeft: () => <BackButton />,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: "#faf9fc" },
      }}
    >
      <Stack.Screen name="[id]" options={{ title: "Shop details" }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  backButton: { alignItems: "center", flexDirection: "row", marginLeft: -6, minHeight: 44, paddingRight: 8 },
  backText: { color: "#111111", fontSize: 16 },
});
