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

import { ErrorMessage } from "../components/ui";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/AuthProvider";

export default function CreateShopScreen() {
  const { isGuest, user } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (!user) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }

  async function saveShop() {
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    setError(null);

    if (!user) {
      setError("Your session expired. Sign in again and retry.");
      return;
    }
    if (!trimmedName) {
      setError("Shop name is required.");
      return;
    }
    if (trimmedName.length > 80) {
      setError("Shop name must be 80 characters or fewer.");
      return;
    }
    if (trimmedDescription.length > 500) {
      setError("Description must be 500 characters or fewer.");
      return;
    }

    setIsSaving(true);
    const { data, error: insertError } = await supabase
      .from("shops")
      .insert({
        description: trimmedDescription,
        name: trimmedName,
        user_id: user.id,
      })
      .select()
      .single();
    setIsSaving(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    router.replace({ pathname: "/shops/[id]", params: { id: data.id } });
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.navBar}>
            <TouchableOpacity accessibilityRole="button" onPress={() => router.back()}>
              <Text style={styles.navCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.navTitle}>New shop</Text>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isSaving}
              onPress={() => void saveShop()}
              style={styles.saveButton}
            >
              {isSaving ? (
                <ActivityIndicator color="#111111" size="small" />
              ) : (
                <Text style={styles.navSave}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.coverPhotoPlaceholder}>
            <Text style={styles.coverPhotoText}>Shop cover photos are coming later</Text>
          </View>

          {error ? <ErrorMessage message={error} /> : null}

          <View style={styles.field}>
            <Text style={styles.label}>Shop name</Text>
            <TextInput
              accessibilityLabel="Shop name"
              autoCapitalize="words"
              maxLength={80}
              onChangeText={setName}
              placeholder="e.g. Moving-out sale"
              placeholderTextColor="#A8A8A8"
              style={styles.input}
              value={name}
            />
          </View>

          <View style={styles.field}>
            <View style={styles.descriptionLabelRow}>
              <Text style={styles.label}>Description</Text>
              <Text style={styles.counter}>{description.length}/500</Text>
            </View>
            <TextInput
              accessibilityLabel="Shop description"
              maxLength={500}
              multiline
              numberOfLines={4}
              onChangeText={setDescription}
              placeholder="What you are selling and why"
              placeholderTextColor="#A8A8A8"
              style={styles.textarea}
              value={description}
            />
          </View>

          <View style={styles.sprintNote}>
            <Text style={styles.sprintNoteTitle}>Sprint 1 shop setup</Text>
            <Text style={styles.sprintNoteText}>
              Themes, pickup locations, and payment handles will be added in a later sprint.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 18 },
  navBar: {
    alignItems: "center",
    flexDirection: "row",
    height: 44,
    justifyContent: "space-between",
  },
  navCancel: { fontSize: 15, color: "#111111" },
  navTitle: { fontSize: 17, fontWeight: "600", color: "#111111" },
  navSave: { fontSize: 15, fontWeight: "600", color: "#111111" },
  saveButton: { alignItems: "flex-end", justifyContent: "center", minHeight: 44, minWidth: 52 },
  coverPhotoPlaceholder: {
    alignItems: "center",
    backgroundColor: "#F7F7F7",
    borderColor: "#A8A8A8",
    borderRadius: 12,
    borderStyle: "dashed",
    borderWidth: 1,
    height: 100,
    justifyContent: "center",
  },
  coverPhotoText: { fontSize: 14, color: "#5C5C5C" },
  field: { gap: 6 },
  descriptionLabelRow: { flexDirection: "row", justifyContent: "space-between" },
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
  textarea: {
    borderColor: "#CFCFCF",
    borderRadius: 10,
    borderWidth: 1,
    color: "#111111",
    fontSize: 15,
    minHeight: 96,
    paddingHorizontal: 12,
    paddingTop: 10,
    textAlignVertical: "top",
  },
  sprintNote: {
    backgroundColor: "#F7F7F7",
    borderRadius: 10,
    gap: 4,
    padding: 14,
  },
  sprintNoteTitle: { color: "#111111", fontSize: 14, fontWeight: "600" },
  sprintNoteText: { color: "#5C5C5C", fontSize: 13, lineHeight: 19 },
});
