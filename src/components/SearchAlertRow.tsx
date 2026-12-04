import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";

import { tapFeedback } from "../lib/haptics";
import { addAlert, fetchAlerts, keywordProblem, normalizeKeyword } from "../lib/listing-alerts";
import { enablePushNotifications } from "../lib/push-notifications";
import { supabase } from "../lib/supabase";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useAuth } from "../providers/AuthProvider";
import { type Colors, fontSize, radius, size } from "../theme";
import { useGuestSignIn } from "./GuestPreviewBanner";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

/**
 * Under a Browse search: "Get notified about new “chair” listings" with a
 * one-tap Alert me. People search for exactly what they want, so this is
 * where an alert is most useful.
 */
export default function SearchAlertRow({ query }: { query: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { user } = useAuth();
  const { promptSignIn } = useGuestSignIn();
  const { announce } = useAccessibility();
  const [keywords, setKeywords] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reload on focus, so alerts added or removed on the alerts screen show here.
  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      fetchAlerts(supabase)
        .then((alerts) => setKeywords(alerts.map((a) => a.keyword)))
        .catch(() => {});
    }, [user]),
  );

  const keyword = normalizeKeyword(query);
  if (keyword.length < 2) return null;
  const isOn = keywords.includes(keyword);

  async function turnOn() {
    if (!user) {
      promptSignIn("get item alerts");
      return;
    }
    const problem = keywordProblem(keyword, keywords);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setIsSaving(true);
    try {
      const alert = await addAlert(supabase, keyword);
      setKeywords((current) => [alert.keyword, ...current]);
      tapFeedback();
      announce(`Alert on. We'll notify you about new ${alert.keyword} listings.`);
      // Asks for notification permission only the first time.
      await enablePushNotifications(supabase, { ask: true }).catch(() => {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the alert. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Ionicons color={colors.accent} name={isOn ? "notifications" : "notifications-outline"} size={20} />
        <Text style={styles.text}>
          {isOn ? "You'll be notified about new " : "Get notified about new "}
          <Text style={styles.keyword}>“{keyword}”</Text> listings
        </Text>
        {isOn ? (
          <TouchableOpacity
            accessibilityHint="Opens your item alerts"
            accessibilityLabel={`Alert on for ${keyword}. Manage alerts`}
            accessibilityRole="button"
            hitSlop={6}
            onPress={() => router.push("/alerts")}
            style={[styles.button, styles.buttonOn]}
          >
            <Ionicons color={colors.success} name="checkmark" size={16} />
            <Text style={[styles.buttonText, styles.buttonTextOn]}>Alert on</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            accessibilityLabel={`Alert me about ${keyword}`}
            accessibilityRole="button"
            accessibilityState={{ busy: isSaving }}
            disabled={isSaving}
            hitSlop={6}
            onPress={() => void turnOn()}
            style={styles.button}
          >
            {isSaving ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : (
              <Text style={styles.buttonText}>Alert me</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  wrap: {
    backgroundColor: colors.accentSurface,
    borderRadius: radius.md,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  row: { alignItems: "center", flexDirection: "row", gap: 10 },
  text: { color: colors.text, flex: 1, fontSize: fontSize.caption, lineHeight: 18 },
  keyword: { fontWeight: "600" },
  button: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: 4,
    justifyContent: "center",
    minHeight: 36,
    minWidth: 88,
    paddingHorizontal: 14,
  },
  buttonOn: { backgroundColor: colors.background, borderColor: colors.success, borderWidth: 1 },
  buttonText: { color: colors.onPrimary, fontSize: fontSize.caption, fontWeight: "600" },
  buttonTextOn: { color: colors.success },
  error: { color: colors.danger, fontSize: fontSize.footnote },
});
