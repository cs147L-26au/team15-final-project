import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useAuth } from "../providers/AuthProvider";
import { type Colors, fontSize, radius, size } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

/** Leaves guest preview and opens sign-in. */
export function useGuestSignIn() {
  const { exitGuest } = useAuth();

  const signIn = useCallback(async () => {
    await exitGuest();
    router.replace("/sign-in");
  }, [exitGuest]);

  /** For actions a guest can't take: explains why and offers to sign in. */
  const promptSignIn = useCallback(
    (action: string) => {
      Alert.alert(
        `Sign in to ${action}`,
        "You're previewing Selli with sample items. Sign in with your Stanford email to do this for real.",
        [
          { text: "Keep previewing", style: "cancel" },
          { text: "Sign in", onPress: () => void signIn() },
        ],
      );
    },
    [signIn],
  );

  return { signIn, promptSignIn };
}

/** Shown at the top of every screen in guest mode. */
export default function GuestPreviewBanner() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest } = useAuth();
  const { signIn } = useGuestSignIn();

  if (!isGuest) return null;

  return (
    <View accessibilityRole="summary" style={styles.banner}>
      <View style={styles.icon}>
        <Ionicons color={colors.accent} name="eye-outline" size={20} />
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>You're previewing Selli</Text>
        <Text style={styles.description}>
          This is how the app looks when you're signed in, with sample items. Sign in to post, save, and contact
          sellers.
        </Text>
      </View>
      <TouchableOpacity accessibilityRole="button" onPress={() => void signIn()} style={styles.signInButton}>
        <Text style={styles.signInText}>Sign in</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  banner: {
    alignItems: "center",
    backgroundColor: colors.accentSurface,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: 10,
    padding: 12,
  },
  icon: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.background,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  copy: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: fontSize.callout, fontWeight: "600" },
  description: { color: colors.text, fontSize: fontSize.footnote, lineHeight: 17 },
  signInButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    justifyContent: "center",
    minHeight: size.touch,
    paddingHorizontal: 14,
  },
  signInText: { color: colors.onPrimary, fontSize: fontSize.callout, fontWeight: "600" },
});
