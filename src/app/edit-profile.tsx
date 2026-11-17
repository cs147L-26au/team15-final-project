import * as ImagePicker from "expo-image-picker";
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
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

import Avatar from "../components/Avatar";
import { ErrorMessage } from "../components/ui";
import { DISPLAY_NAME_MAX_LENGTH, validateDisplayName } from "../lib/profile";
import { useAuth } from "../providers/AuthProvider";
import { useProfile } from "../providers/ProfileProvider";

function messageFrom(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function EditProfileScreen() {
  const { isGuest, user } = useAuth();
  const { avatarUrl, profile, removeAvatar, saveDisplayName, setAvatarFromFile } = useProfile();
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);

  // The profile may still be loading when this screen opens.
  useEffect(() => {
    if (profile && !displayName) setDisplayName(profile.display_name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.display_name]);

  if (!user) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }

  async function pickPhoto() {
    if (isSaving || isUpdatingPhoto) return;
    setError(null);
    setIsUpdatingPhoto(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        mediaTypes: ["images"],
        quality: 0.7,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      await setAvatarFromFile(asset.uri, asset.mimeType ?? "image/jpeg");
    } catch (uploadError) {
      setError(messageFrom(uploadError, "Unable to upload that photo."));
    } finally {
      setIsUpdatingPhoto(false);
    }
  }

  async function clearPhoto() {
    setError(null);
    setIsUpdatingPhoto(true);
    try {
      await removeAvatar();
    } catch (removeError) {
      setError(messageFrom(removeError, "Unable to remove your photo."));
    } finally {
      setIsUpdatingPhoto(false);
    }
  }

  async function save() {
    setError(null);
    const validationError = validateDisplayName(displayName);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    try {
      await saveDisplayName(displayName);
      router.back();
    } catch (saveError) {
      setError(messageFrom(saveError, "Unable to save your profile."));
    } finally {
      setIsSaving(false);
    }
  }

  const isBusy = isSaving || isUpdatingPhoto;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.navBar}>
            <TouchableOpacity accessibilityRole="button" onPress={() => router.back()}>
              <Text style={styles.navCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.navTitle}>Edit profile</Text>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isBusy || !profile}
              onPress={() => void save()}
              style={styles.saveButton}
            >
              {isSaving ? (
                <ActivityIndicator color="#111111" size="small" />
              ) : (
                <Text style={[styles.navSave, (isBusy || !profile) && styles.disabled]}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          {error ? <ErrorMessage message={error} /> : null}

          <View style={styles.photoSection}>
            <View>
              <Avatar name={displayName || profile?.display_name} size={112} uri={avatarUrl} />
              {isUpdatingPhoto ? (
                <View style={styles.photoOverlay}>
                  <ActivityIndicator color="#FFFFFF" />
                </View>
              ) : null}
            </View>
            <View style={styles.photoActions}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={isBusy}
                onPress={() => void pickPhoto()}
              >
                <Text style={styles.photoLink}>{avatarUrl ? "Change photo" : "Add photo"}</Text>
              </TouchableOpacity>
              {profile?.avatar_path ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  disabled={isBusy}
                  onPress={() => void clearPhoto()}
                >
                  <Text style={[styles.photoLink, styles.removeLink]}>Remove</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Display name</Text>
              <Text style={styles.counter}>
                {displayName.length}/{DISPLAY_NAME_MAX_LENGTH}
              </Text>
            </View>
            <TextInput
              accessibilityLabel="Display name"
              autoCapitalize="words"
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              onChangeText={setDisplayName}
              placeholder="How buyers will see you"
              placeholderTextColor="#A8A8A8"
              returnKeyType="done"
              onSubmitEditing={() => void save()}
              style={styles.input}
              value={displayName}
            />
            <Text style={styles.hint}>Shown on your shops and listings.</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.readOnly}>{user.email}</Text>
            <Text style={styles.hint}>Only you can see your email.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  content: { padding: 20, gap: 20 },
  navBar: { alignItems: "center", flexDirection: "row", height: 44, justifyContent: "space-between" },
  navCancel: { fontSize: 15, color: "#111111" },
  navTitle: { fontSize: 17, fontWeight: "600", color: "#111111" },
  navSave: { fontSize: 15, fontWeight: "600", color: "#111111" },
  disabled: { color: "#A8A8A8" },
  saveButton: { alignItems: "flex-end", justifyContent: "center", minHeight: 44, minWidth: 52 },
  photoSection: { alignItems: "center", gap: 10 },
  photoOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
    borderRadius: 56,
    justifyContent: "center",
  },
  photoActions: { flexDirection: "row", gap: 20 },
  photoLink: { color: "#111111", fontSize: 14, textDecorationLine: "underline" },
  removeLink: { color: "#B42318" },
  field: { gap: 6 },
  labelRow: { flexDirection: "row", justifyContent: "space-between" },
  label: { fontSize: 13, fontWeight: "500", color: "#111111" },
  counter: { fontSize: 12, color: "#767676" },
  input: {
    borderColor: "#CFCFCF",
    borderRadius: 10,
    borderWidth: 1,
    color: "#111111",
    fontSize: 15,
    height: 44,
    paddingHorizontal: 12,
  },
  readOnly: {
    backgroundColor: "#F7F7F7",
    borderRadius: 10,
    color: "#5C5C5C",
    fontSize: 15,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  hint: { fontSize: 12, color: "#767676" },
});
