import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, ErrorMessage } from "../components/ui";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/AuthProvider";

const MIN_PASSWORD_LENGTH = 6;

export default function SettingsScreen() {
  const { isGuest, user } = useAuth();
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  if (!user) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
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
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.navBar}>
            <TouchableOpacity
              accessibilityLabel="Back"
              accessibilityRole="button"
              onPress={() => router.back()}
              style={styles.backBtn}
            >
              <Ionicons name="chevron-back" size={22} color="#111111" />
            </TouchableOpacity>
            <Text style={styles.navTitle}>Settings</Text>
          </View>

          <Text style={styles.sectionLabel}>ACCOUNT</Text>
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
              <Ionicons name="chevron-forward" size={16} color="#767676" />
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
                color="#767676"
              />
            </TouchableOpacity>
            {isChangingPassword ? (
              <View style={styles.passwordForm}>
                {passwordError ? <ErrorMessage message={passwordError} /> : null}
                <TextInput
                  accessibilityLabel="New password"
                  autoCapitalize="none"
                  autoComplete="new-password"
                  onChangeText={setNewPassword}
                  placeholder="New password"
                  placeholderTextColor="#A8A8A8"
                  secureTextEntry
                  style={styles.input}
                  textContentType="newPassword"
                  value={newPassword}
                />
                <TextInput
                  accessibilityLabel="Confirm new password"
                  autoCapitalize="none"
                  autoComplete="new-password"
                  onChangeText={setConfirmPassword}
                  onSubmitEditing={() => void savePassword()}
                  placeholder="Confirm new password"
                  placeholderTextColor="#A8A8A8"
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

          <Text style={styles.sectionLabel}>COMMUNITY</Text>
          <View style={styles.group}>
            <TouchableOpacity
              accessibilityHint="Opens the welcome tour and community norms"
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/onboarding", params: { review: "1" } })}
              style={[styles.row, styles.rowNoBorder]}
            >
              <View style={styles.rowWithIcon}>
                <Ionicons name="heart-outline" size={18} color="#3D3D3D" />
                <Text style={styles.rowLabel}>Welcome tour & community norms</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#767676" />
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionLabel}>PRIVACY</Text>
          <View style={styles.group}>
            <View style={[styles.rowStacked, styles.rowNoBorder]}>
              <Text style={styles.rowLabel}>What others can see</Text>
              <Text style={styles.rowHelp}>
                Other Selli users see your display name, profile photo, and published shops and
                listings. Your email, cart, and saved items stay private.
              </Text>
            </View>
          </View>

          <Text style={styles.sectionLabel}>ABOUT</Text>
          <View style={styles.group}>
            <View style={[styles.row, styles.rowNoBorder]}>
              <Text style={styles.rowLabel}>Version</Text>
              <Text style={styles.rowValue}>{version}</Text>
            </View>
          </View>

          {signOutError ? <ErrorMessage message={signOutError} /> : null}
          <TouchableOpacity
            accessibilityRole="button"
            disabled={isSigningOut}
            onPress={() => void signOut()}
            style={styles.signOutBtn}
          >
            {isSigningOut ? (
              <ActivityIndicator color="#B42318" />
            ) : (
              <Text style={styles.signOutText}>Sign out</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  content: { padding: 20, gap: 8, paddingBottom: 40 },
  navBar: { alignItems: "center", flexDirection: "row", gap: 8, height: 44, marginBottom: 8 },
  backBtn: { alignItems: "flex-start", height: 44, justifyContent: "center", width: 44 },
  navTitle: { color: "#111111", fontSize: 17, fontWeight: "600" },
  sectionLabel: { color: "#767676", fontSize: 12, fontWeight: "600", letterSpacing: 0.6, marginTop: 12 },
  group: { borderColor: "#E0E0E0", borderRadius: 12, borderWidth: 1, paddingHorizontal: 14 },
  row: {
    alignItems: "center",
    borderBottomColor: "#E0E0E0",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    minHeight: 52,
  },
  rowStacked: { borderBottomColor: "#E0E0E0", borderBottomWidth: 1, gap: 4, paddingVertical: 14 },
  rowNoBorder: { borderBottomWidth: 0 },
  rowLabel: { color: "#111111", fontSize: 15 },
  rowWithIcon: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: 10 },
  rowValue: { color: "#5C5C5C", flexShrink: 1, fontSize: 14 },
  rowHelp: { color: "#5C5C5C", fontSize: 13, lineHeight: 19 },
  passwordForm: { borderTopColor: "#E0E0E0", borderTopWidth: 1, gap: 10, paddingVertical: 14 },
  input: {
    borderColor: "#CFCFCF",
    borderRadius: 10,
    borderWidth: 1,
    color: "#111111",
    fontSize: 15,
    height: 44,
    paddingHorizontal: 12,
  },
  notice: { color: "#067647", fontSize: 13, marginTop: 4 },
  signOutBtn: {
    alignItems: "center",
    borderColor: "#FECDCA",
    borderRadius: 12,
    borderWidth: 1,
    height: 50,
    justifyContent: "center",
    marginTop: 24,
  },
  signOutText: { color: "#B42318", fontSize: 16, fontWeight: "600" },
});
