import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { Redirect, router } from "expo-router";
import GuestPreviewBanner from "../components/GuestPreviewBanner";
import ScreenHeader from "../components/ScreenHeader";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { Text, TextInput } from "../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, ErrorMessage } from "../components/ui";
import { formatFontScale, type MotionPreference } from "../lib/accessibility";
import { APPEARANCE_OPTIONS } from "../lib/appearance";
import { unregisterPushToken } from "../lib/push-notifications";
import { supabase } from "../lib/supabase";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useAuth } from "../providers/AuthProvider";
import { type Colors, fontSize } from "../theme";
import { KeyboardDoneBar } from "../components/KeyboardDoneBar";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

const SCREEN_READER = Platform.OS === "ios" ? "VoiceOver" : "TalkBack";
const TEXT_SIZE_PATH = Platform.OS === "ios"
  ? "Settings → Accessibility → Display & Text Size → Larger Text"
  : "Settings → Accessibility → Font size";

const MIN_PASSWORD_LENGTH = 6;

export default function SettingsScreen() {
  const { colors, preference: appearance, scheme, setPreference: setAppearance } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const { preferences, setPreferences, systemReduceMotion, screenReaderEnabled } = useAccessibility();
  const { fontScale } = useWindowDimensions();
  const motionOptions: { value: MotionPreference; label: string }[] = [
    { value: "system", label: `Phone (${systemReduceMotion ? "on" : "off"})` },
    { value: "reduce", label: "On" },
    { value: "full", label: "Off" },
  ];

  // Guests can use Accessibility and About; account settings need sign-in.
  if (!user && !isGuest) {
    return <Redirect href="/sign-in" />;
  }

  function closePasswordForm() {
    setIsChangingPassword(false);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError(null);
  }

  async function savePassword() {
    setPasswordError(null);
    setPasswordNotice(null);
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    setIsSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setIsSavingPassword(false);

    if (error) {
      setPasswordError(error.message);
      return;
    }
    closePasswordForm();
    setPasswordNotice("Password updated.");
  }

  async function signOut() {
    setSignOutError(null);
    setIsSigningOut(true);
    // Stop this account's alerts reaching the phone; needs the session, so do it first.
    await unregisterPushToken(supabase).catch(() => {});
    const { error } = await supabase.auth.signOut();
    setIsSigningOut(false);
    if (error) {
      setSignOutError(error.message);
      return;
    }
    router.replace("/sign-in");
  }

  const version = Constants.expoConfig?.version ?? "—";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <ScreenHeader backTo="/(tabs)/profile" title="Settings" />

          {user ? (
            <>
              <Text accessibilityRole="header" style={styles.sectionLabel}>Account</Text>
              <View style={styles.group}>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Email</Text>
                  <Text numberOfLines={1} style={styles.rowValue}>
                    {user.email}
                  </Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => router.push("/edit-profile")}
                  style={styles.row}
                >
                  <Text style={styles.rowLabel}>Edit profile</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isChangingPassword }}
                  onPress={() => (isChangingPassword ? closePasswordForm() : setIsChangingPassword(true))}
                  style={[styles.row, styles.rowNoBorder]}
                >
                  <Text style={styles.rowLabel}>Change password</Text>
                  <Ionicons
                    name={isChangingPassword ? "chevron-up" : "chevron-down"}
                    size={16}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
                {isChangingPassword ? (
                  <View style={styles.passwordForm}>
                    {passwordError ? <ErrorMessage message={passwordError} /> : null}
                    <TextInput
                      inputAccessoryViewID="settings-keyboard"
                      accessibilityLabel="New password"
                      autoCapitalize="none"
                      autoComplete="new-password"
                      onChangeText={setNewPassword}
                      placeholder="New password"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry
                      style={styles.input}
                      textContentType="newPassword"
                      value={newPassword}
                    />
                    <TextInput
                      inputAccessoryViewID="settings-keyboard"
                      accessibilityLabel="Confirm new password"
                      autoCapitalize="none"
                      autoComplete="new-password"
                      onChangeText={setConfirmPassword}
                      onSubmitEditing={() => void savePassword()}
                      placeholder="Confirm new password"
                      placeholderTextColor={colors.textMuted}
                      secureTextEntry
                      style={styles.input}
                      textContentType="newPassword"
                      value={confirmPassword}
                    />
                    <Button loading={isSavingPassword} onPress={() => void savePassword()}>
                      Update password
                    </Button>
                  </View>
                ) : null}
              </View>
              {passwordNotice ? <Text style={styles.notice}>{passwordNotice}</Text> : null}

            </>
          ) : (
            <GuestPreviewBanner />
          )}

          <Text accessibilityRole="header" style={styles.sectionLabel}>Appearance</Text>
          <View style={styles.group}>
            <View style={[styles.rowStacked, styles.rowNoBorder]}>
              <Text style={styles.rowLabel}>Theme</Text>
              <Text style={styles.rowHelp}>
                System matches your phone’s light or dark setting{appearance === "system" ? `, currently ${scheme}` : ""}.
              </Text>
              <View accessibilityLabel="Theme" accessibilityRole="radiogroup" style={styles.segment}>
                {APPEARANCE_OPTIONS.map((option) => {
                  const selected = appearance === option.value;
                  return (
                    <TouchableOpacity
                      accessibilityLabel={option.value === "system" ? `Match phone setting, currently ${scheme}` : option.label}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      key={option.value}
                      onPress={() => setAppearance(option.value)}
                      style={[styles.segmentOption, selected && styles.segmentSelected]}
                    >
                      <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>

          <Text accessibilityRole="header" style={styles.sectionLabel}>Accessibility</Text>
          <View style={styles.group}>
            <View style={styles.rowStacked}>
              <Text style={styles.rowLabel}>Reduce motion</Text>
              <Text style={styles.rowHelp}>
                Screens and sheets fade instead of sliding, and the map jumps instead of gliding.
              </Text>
              <View accessibilityLabel="Reduce motion" accessibilityRole="radiogroup" style={styles.segment}>
                {motionOptions.map((option) => {
                  const selected = preferences.motion === option.value;
                  return (
                    <TouchableOpacity
                      accessibilityLabel={option.value === "system" ? `Match phone setting, currently ${systemReduceMotion ? "on" : "off"}` : option.label}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      key={option.value}
                      onPress={() => setPreferences({ motion: option.value })}
                      style={[styles.segmentOption, selected && styles.segmentSelected]}
                    >
                      <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{option.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
            <View style={styles.row}>
              <View style={styles.rowCopy}>
                <Text style={styles.rowLabel}>Spoken confirmations</Text>
                <Text style={styles.rowHelp}>
                  With {SCREEN_READER} on, hear “Saved”, result counts, and other updates as they happen.
                </Text>
              </View>
              <Switch
                accessibilityLabel="Spoken confirmations"
                ios_backgroundColor={colors.borderStrong}
                onValueChange={(announcements) => setPreferences({ announcements })}
                trackColor={{ false: colors.borderStrong, true: colors.success }}
                value={preferences.announcements}
              />
            </View>
            <View style={styles.rowStacked}>
              <View style={styles.rowSplit}>
                <Text style={styles.rowLabel}>Text size</Text>
                <Text style={styles.rowValue}>{formatFontScale(fontScale)}</Text>
              </View>
              <Text style={styles.rowHelp}>
                Selli follows your phone’s text size. To change it, go to {TEXT_SIZE_PATH}.
              </Text>
            </View>
            <View style={[styles.row, styles.rowNoBorder]}>
              <Text style={styles.rowLabel}>{SCREEN_READER}</Text>
              <Text style={styles.rowValue}>{screenReaderEnabled ? "On" : "Off"}</Text>
            </View>
          </View>

          {user ? (
            <>
              <Text accessibilityRole="header" style={styles.sectionLabel}>Privacy</Text>
              <View style={styles.group}>
                <View style={[styles.rowStacked, styles.rowNoBorder]}>
                  <Text style={styles.rowLabel}>What others can see</Text>
                  <Text style={styles.rowHelp}>
                    Other Selli users see your display name, profile photo, the contact email and
                    payment methods you choose to share, and listings and their pickup spots. Your
                    account email, cart, saved items, and collections stay private.
                  </Text>
                </View>
              </View>

            </>
          ) : null}

          <Text accessibilityRole="header" style={styles.sectionLabel}>About</Text>
          <View style={styles.group}>
            {/* Redesign review: the new Expressive welcome page. Remove once the tour ships. */}
            <TouchableOpacity
              accessibilityHint="Opens the new welcome screen design"
              accessibilityRole="button"
              onPress={() => router.push("/welcome-preview")}
              style={styles.row}
            >
              <Text style={styles.rowLabel}>Preview new welcome screen</Text>
              <Ionicons color={colors.textMuted} name="chevron-forward" size={16} />
            </TouchableOpacity>
            <View style={[styles.row, styles.rowNoBorder]}>
              <Text style={styles.rowLabel}>Version</Text>
              <Text style={styles.rowValue}>{version}</Text>
            </View>
          </View>

          {user ? (
            <>
              {signOutError ? <ErrorMessage message={signOutError} /> : null}
              <TouchableOpacity
                accessibilityRole="button"
                disabled={isSigningOut}
                onPress={() => void signOut()}
                style={styles.signOutBtn}
              >
                {isSigningOut ? (
                  <ActivityIndicator color={colors.danger} />
                ) : (
                  <Text style={styles.signOutText}>Sign out</Text>
                )}
              </TouchableOpacity>
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
      <KeyboardDoneBar nativeID="settings-keyboard" />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: 20, gap: 8, paddingBottom: 40 },
  sectionLabel: { color: colors.text, fontSize: fontSize.title, fontWeight: "600", marginTop: 16 },
  group: { borderColor: colors.border, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14 },
  row: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    minHeight: 52,
  },
  rowStacked: { borderBottomColor: colors.border, borderBottomWidth: 1, gap: 4, paddingVertical: 14 },
  rowNoBorder: { borderBottomWidth: 0 },
  rowLabel: { color: colors.text, fontSize: 15 },
  rowCopy: { flex: 1, gap: 2, paddingVertical: 12 },
  rowSplit: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  // Same segmented control as the Me tab: a soft track with a darker chosen option.
  segment: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    flexDirection: "row",
    marginTop: 8,
    padding: 4,
  },
  segmentOption: { alignItems: "center", borderRadius: 10, flex: 1, justifyContent: "center", minHeight: 40, paddingHorizontal: 6 },
  segmentSelected: { backgroundColor: colors.selectedFill },
  segmentText: { color: colors.textSecondary, fontSize: 14, fontWeight: "600", textAlign: "center" },
  segmentTextSelected: { color: colors.text },
  rowValue: { color: colors.textSecondary, flexShrink: 1, fontSize: 14 },
  rowHelp: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  passwordForm: { borderTopColor: colors.border, borderTopWidth: 1, gap: 10, paddingVertical: 14 },
  input: {
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  notice: { color: colors.success, fontSize: 13, marginTop: 4 },
  signOutBtn: {
    alignItems: "center",
    borderColor: colors.dangerBorder,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 50,
    justifyContent: "center",
    marginTop: 24,
  },
  signOutText: { color: colors.danger, fontSize: 16, fontWeight: "600" },
});
