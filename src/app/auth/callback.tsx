import { Redirect, router } from "expo-router";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import { ErrorMessage, FullScreenLoader } from "../../components/ui";
import { useAuth } from "../../providers/AuthProvider";
import { type Colors } from "../../theme";
import { useThemedStyles } from "../../providers/ThemeProvider";

export default function AuthCallbackScreen() {
  const styles = useThemedStyles(makeStyles);
  const { authCallbackError, isHandlingAuthCallback, isLoading, session } = useAuth();

  if (isLoading || isHandlingAuthCallback) {
    return <FullScreenLoader label="Confirming your email…" />;
  }
  if (session) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          Email confirmation
        </Text>
        <ErrorMessage
          message={
            authCallbackError ??
            "We could not finish signing you in. The link may have expired. Return to Selli and sign in with your email and password."
          }
        />
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => router.replace("/sign-in")}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Return to sign in</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { flex: 1, gap: 18, justifyContent: "center", padding: 20 },
  title: { color: colors.text, fontSize: 28, fontWeight: "700" },
  button: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: 12,
    minHeight: 50,
    justifyContent: "center",
  },
  buttonText: { color: colors.onInk, fontSize: 15, fontWeight: "600" },
});
