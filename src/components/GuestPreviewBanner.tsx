import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback } from "react";
import { Alert, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";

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
      <Ionicons color={colors.textSecondary} name="eye-outline" size={18} />
      <Text numberOfLines={2} style={styles.description}>
        Previewing with sample items
      </Text>
      <TouchableOpacity
        accessibilityHint="Sign in to post, save, and contact sellers"
        accessibilityRole="button"
        hitSlop={8}
        onPress={() => void signIn()}
        style={styles.signInButton}
      >
        <Text style={styles.signInText}>Sign in</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  banner: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: 10,
    minHeight: size.touch,
    paddingLeft: 14,
    paddingRight: 6,
  },
  description: { color: colors.textSecondary, flex: 1, fontSize: fontSize.footnote, fontWeight: "500" },
  signInButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: size.touch,
    paddingHorizontal: 10,
  },
  signInText: { color: colors.link, fontSize: fontSize.footnote, fontWeight: "700" },
});
