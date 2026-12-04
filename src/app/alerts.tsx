import { Ionicons } from "@expo/vector-icons";
import { Redirect, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import GuestPreviewBanner, { useGuestSignIn } from "../components/GuestPreviewBanner";
import { KeyboardDoneBar } from "../components/KeyboardDoneBar";
import ScreenHeader from "../components/ScreenHeader";
import { Button, ErrorMessage } from "../components/ui";
import { tapFeedback } from "../lib/haptics";
import {
  MAX_ALERTS,
  MAX_KEYWORD_LENGTH,
  addAlert,
  alertNotificationContent,
  bestMatchingKeyword,
  fetchAlerts,
  keywordProblem,
  normalizeKeyword,
  removeAlert,
  type ListingAlert,
} from "../lib/listing-alerts";
import {
  enablePushNotifications,
  limitedReason,
  showLocalAlert,
  type PushStatus,
} from "../lib/push-notifications";
import { supabase } from "../lib/supabase";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useAuth } from "../providers/AuthProvider";
import { type Colors, fontSize, radius, size } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

const SUGGESTIONS = ["desk", "chair", "monitor", "mini fridge", "bike", "lamp"];

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

export default function AlertsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, isLoading: isAuthLoading, user } = useAuth();
  const { promptSignIn } = useGuestSignIn();
  const { announce } = useAccessibility();
  // Browse passes its search, so "No matching items" can become an alert in one tap.
  const { keyword: initialKeyword } = useLocalSearchParams<{ keyword?: string }>();

  const [alerts, setAlerts] = useState<ListingAlert[]>([]);
  const [draft, setDraft] = useState(initialKeyword ?? "");
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<PushStatus | null>(null);
  const [isEnabling, setIsEnabling] = useState(false);
  const [testNotice, setTestNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }
    try {
      setAlerts(await fetchAlerts(supabase));
      setError(null);
    } catch (e) {
      setError(`Could not load your alerts. ${errorText(e)}`);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Recheck permission on return from phone Settings, where people turn it on.
  useFocusEffect(
    useCallback(() => {
      void load();
      const refresh = () => {
        if (!user) return;
        enablePushNotifications(supabase, { ask: false })
          .then(setPushStatus)
          .catch(() => setPushStatus("inApp"));
      };
      refresh();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") refresh();
      });
      return () => subscription.remove();
    }, [load, user]),
  );

  if (!isAuthLoading && !user && !isGuest) {
    return <Redirect href="/sign-in" />;
  }

  async function turnOnNotifications() {
    setIsEnabling(true);
    try {
      setPushStatus(await enablePushNotifications(supabase, { ask: true }));
    } catch (e) {
      setError(`Could not turn on notifications. ${errorText(e)}`);
    } finally {
      setIsEnabling(false);
    }
  }

  async function add(raw = draft) {
    if (!user) {
      promptSignIn("get item alerts");
      return;
    }
    const problem = keywordProblem(raw, alerts.map((a) => a.keyword));
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setIsAdding(true);
    try {
      const alert = await addAlert(supabase, raw);
      setAlerts((current) => [alert, ...current]);
      setDraft("");
      tapFeedback();
      announce(`Alert added for ${alert.keyword}`);
      // Ask for permission at the moment it makes sense: right after the first alert.
      if (pushStatus === "undetermined") await turnOnNotifications();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setIsAdding(false);
    }
  }

  // Development only: test the notification and tap-to-open without a second account.
  async function sendTestAlert() {
    setError(null);
    setTestNotice(null);
    try {
      const keywords = alerts.map((a) => a.keyword);
      const { data, error: listingError } = await supabase
        .from("listings")
        .select("id, name, price_cents")
        .not("published_at", "is", null)
        .order("published_at", { ascending: false })
        .limit(100);
      if (listingError) throw listingError;
      const match = (data ?? []).find((l) => bestMatchingKeyword(l.name, keywords));
      const listing = match ?? data?.[0];
      if (!listing) {
        setError("Post a listing first, so the test alert has something to open.");
        return;
      }
      const keyword = bestMatchingKeyword(listing.name, keywords) ?? keywords[0] ?? "test";
      await showLocalAlert(
        alertNotificationContent({ id: listing.id, name: listing.name, priceCents: listing.price_cents }, keyword),
        3,
      );
      const which = match
        ? `for “${listing.name}”`
        : `using the newest listing, “${listing.name}”, since nothing on Selli matches your alerts yet,`;
      setTestNotice(`A test alert ${which} arrives in 3 seconds. Go to the home screen to see it as a banner, then tap it.`);
    } catch (e) {
      setError(`Could not send a test alert. ${errorText(e)}`);
    }
  }

  async function remove(alert: ListingAlert) {
    setRemovingId(alert.id);
    try {
      await removeAlert(supabase, alert.id);
      setAlerts((current) => current.filter((a) => a.id !== alert.id));
      announce(`Removed alert for ${alert.keyword}`);
    } catch (e) {
      setError(`Could not remove “${alert.keyword}”. ${errorText(e)}`);
    } finally {
      setRemovingId(null);
    }
  }

  const keywords = alerts.map((a) => a.keyword);
  const suggestions = SUGGESTIONS.filter((s) => !keywords.includes(s));
  const preview = normalizeKeyword(draft);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
        >
          <ScreenHeader backTo="/(tabs)/profile" title="Item alerts" />
          <GuestPreviewBanner />

          <Text style={styles.intro}>
            Get a notification the moment someone lists what you’re looking for. An alert for
            “chair” catches “Desk chair” and “Chairs (2)”.
          </Text>

          {user ? <PushStatusNotice busy={isEnabling} onTurnOn={() => void turnOnNotifications()} status={pushStatus} /> : null}

          <View style={styles.addRow}>
            <TextInput
              accessibilityHint="Item name to get notified about"
              accessibilityLabel="Alert keyword"
              autoCapitalize="none"
              autoCorrect={false}
              inputAccessoryViewID="alerts-keyboard"
              maxLength={MAX_KEYWORD_LENGTH}
              onChangeText={(text) => {
                setDraft(text);
                if (error) setError(null);
              }}
              onSubmitEditing={() => void add()}
              placeholder="e.g. monitor"
              placeholderTextColor={colors.textMuted}
              returnKeyType="done"
              style={styles.input}
              value={draft}
            />
            <Button
              disabled={preview.length < 2}
              loading={isAdding}
              onPress={() => void add()}
              style={styles.addButton}
            >
              Add
            </Button>
          </View>
          {error ? <ErrorMessage message={error} /> : null}

          {suggestions.length > 0 && alerts.length < MAX_ALERTS ? (
            <View style={styles.suggestions}>
              <Text style={styles.caption}>Popular on campus</Text>
              <View style={styles.chips}>
                {suggestions.map((s) => (
                  <TouchableOpacity
                    accessibilityHint="Adds an alert"
                    accessibilityLabel={`Add alert for ${s}`}
                    accessibilityRole="button"
                    disabled={isAdding}
                    key={s}
                    onPress={() => void add(s)}
                    style={styles.chip}
                  >
                    <Ionicons color={colors.text} name="add" size={16} />
                    <Text style={styles.chipText}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : null}

          <Text accessibilityRole="header" style={styles.sectionLabel}>
            Your alerts{alerts.length > 0 ? ` (${alerts.length}/${MAX_ALERTS})` : ""}
          </Text>
          {isLoading ? (
            <ActivityIndicator color={colors.text} style={styles.loader} />
          ) : alerts.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons color={colors.textMuted} name="notifications-outline" size={28} />
              <Text style={styles.emptyText}>
                {user ? "No alerts yet. Add one above." : "Sign in to get alerts when items you want are listed."}
              </Text>
            </View>
          ) : (
            <View style={styles.group}>
              {alerts.map((alert, index) => (
                <View key={alert.id} style={[styles.row, index === alerts.length - 1 && styles.rowLast]}>
                  <Ionicons color={colors.accent} name="notifications" size={18} />
                  <Text style={styles.keyword}>{alert.keyword}</Text>
                  <TouchableOpacity
                    accessibilityLabel={`Remove alert for ${alert.keyword}`}
                    accessibilityRole="button"
                    disabled={removingId === alert.id}
                    onPress={() => void remove(alert)}
                    style={styles.removeBtn}
                  >
                    {removingId === alert.id ? (
                      <ActivityIndicator color={colors.textMuted} />
                    ) : (
                      <Ionicons color={colors.textMuted} name="close-circle" size={22} />
                    )}
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {__DEV__ && user && (pushStatus === "enabled" || pushStatus === "inApp") ? (
            <View style={styles.devBox}>
              <Button icon="flask-outline" onPress={() => void sendTestAlert()} variant="secondary">
                Send a test alert
              </Button>
              <Text style={styles.caption}>
                {testNotice ?? "Development only. Shows what an alert looks like and opens the listing when tapped."}
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
      <KeyboardDoneBar nativeID="alerts-keyboard" />
    </SafeAreaView>
  );
}

function PushStatusNotice({
  busy,
  onTurnOn,
  status,
}: {
  busy: boolean;
  onTurnOn: () => void;
  status: PushStatus | null;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  if (status === null || status === "enabled") return null;

  const copy =
    status === "denied"
      ? { text: "Notifications are off for Selli, so alerts can’t reach you.", action: "Open Settings", onPress: () => void Linking.openSettings() }
      : status === "undetermined"
        ? { text: "Turn on notifications so alerts reach you even when Selli is closed.", action: "Turn on", onPress: onTurnOn }
        : { text: limitedReason(status), action: null, onPress: null };

  return (
    <View accessibilityRole="summary" style={styles.notice}>
      <Ionicons color={colors.accent} name="notifications-off-outline" size={20} />
      <Text style={styles.noticeText}>{copy.text}</Text>
      {copy.action && copy.onPress ? (
        <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={copy.onPress} style={styles.noticeBtn}>
          {busy ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <Text style={styles.noticeBtnText}>{copy.action}</Text>
          )}
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  intro: { color: colors.textSecondary, fontSize: fontSize.callout, lineHeight: 20 },
  notice: {
    alignItems: "center",
    backgroundColor: colors.accentSurface,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: 10,
    padding: 12,
  },
  noticeText: { color: colors.text, flex: 1, fontSize: fontSize.caption, lineHeight: 18 },
  noticeBtn: { alignItems: "center", justifyContent: "center", minHeight: size.touch, paddingHorizontal: 4 },
  noticeBtnText: { color: colors.accent, fontSize: fontSize.callout, fontWeight: "600" },
  addRow: { alignItems: "center", flexDirection: "row", gap: 8 },
  input: {
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    flex: 1,
    fontSize: fontSize.body,
    minHeight: size.button,
    paddingHorizontal: 12,
  },
  addButton: { paddingHorizontal: 20 },
  suggestions: { gap: 8 },
  caption: { color: colors.textSecondary, fontSize: fontSize.caption },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    flexDirection: "row",
    gap: 4,
    minHeight: 36,
    paddingHorizontal: 12,
  },
  chipText: { color: colors.text, fontSize: fontSize.caption, fontWeight: "500" },
  sectionLabel: { color: colors.text, fontSize: fontSize.title, fontWeight: "600", marginTop: 8 },
  loader: { marginTop: 8 },
  empty: {
    alignItems: "center",
    borderRadius: radius.md,
    gap: 8,
    padding: 24,
  },
  emptyText: { color: colors.textSecondary, fontSize: fontSize.caption, textAlign: "center" },
  group: { borderColor: colors.border, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: 14 },
  row: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 52,
  },
  rowLast: { borderBottomWidth: 0 },
  keyword: { color: colors.text, flex: 1, fontSize: fontSize.body },
  devBox: { gap: 8, marginTop: 16 },
  removeBtn: { alignItems: "center", height: size.touch, justifyContent: "center", width: size.touch },
});
