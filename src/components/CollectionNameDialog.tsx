import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "./Typography";

import { COLLECTION_NAME_MAX_LENGTH, validateCollectionName } from "../lib/collections";

import { ErrorMessage } from "./ui";
import { KeyboardDoneBar } from "./KeyboardDoneBar";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Props = {
  visible: boolean;
  title: string;
  confirmLabel: string;
  initialName?: string;
  /** Names already in use, to catch duplicates before saving. */
  existingNames: readonly string[];
  onCancel: () => void;
  /** Throw to show the error in the dialog and keep it open. */
  onSubmit: (name: string) => Promise<void>;
};

/** Small cross-platform prompt for creating or renaming a collection. */
export default function CollectionNameDialog({
  visible,
  title,
  confirmLabel,
  initialName = "",
  existingNames,
  onCancel,
  onSubmit,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setError(null);
    }
  }, [visible, initialName]);

  async function submit() {
    const validationError = validateCollectionName(name, existingNames, initialName || undefined);
    if (validationError) {
      setError(validationError);
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onSubmit(name.trim());
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to save this collection.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal animationType="fade" onRequestClose={onCancel} transparent visible={visible}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.backdrop}
      >
        <Pressable accessibilityLabel="Close" onPress={onCancel} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <TextInput
            inputAccessoryViewID="collection-name-keyboard"
            accessibilityLabel="Collection name"
            autoFocus
            maxLength={COLLECTION_NAME_MAX_LENGTH}
            onChangeText={(value) => {
              setName(value);
              if (error) setError(null);
            }}
            onSubmitEditing={() => void submit()}
            placeholder="e.g. Dorm ideas"
            placeholderTextColor={colors.textMuted}
            returnKeyType="done"
            style={styles.input}
            value={name}
          />
          {error ? <ErrorMessage message={error} /> : null}
          <View style={styles.metaRow}>
            <Text style={styles.counter}>
              {name.length}/{COLLECTION_NAME_MAX_LENGTH}
            </Text>
          </View>
          <View style={styles.actions}>
            <TouchableOpacity accessibilityRole="button" onPress={onCancel} style={styles.button}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ disabled: isSaving }}
              disabled={isSaving}
              onPress={() => void submit()}
              style={[styles.button, styles.confirmButton]}
            >
              {isSaving ? (
                <ActivityIndicator color={colors.onInk} size="small" />
              ) : (
                <Text style={styles.confirmText}>{confirmLabel}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
      <KeyboardDoneBar nativeID="collection-name-keyboard" />
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  backdrop: {
    alignItems: "center",
    backgroundColor: colors.backdrop,
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  card: { backgroundColor: colors.background, borderRadius: 16, gap: 10, maxWidth: 400, padding: 20, width: "100%" },
  title: { color: colors.text, fontSize: 17, fontWeight: "700" },
  input: {
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  metaRow: { flexDirection: "row", justifyContent: "flex-end", minHeight: 16 },
  counter: { color: colors.textMuted, fontSize: 12 },
  actions: { flexDirection: "row", gap: 10, justifyContent: "flex-end", marginTop: 4 },
  button: { alignItems: "center", borderRadius: 12, minHeight: 44, justifyContent: "center", minWidth: 88, paddingHorizontal: 16 },
  confirmButton: { backgroundColor: colors.ink },
  cancelText: { color: colors.text, fontSize: 15, fontWeight: "500" },
  confirmText: { color: colors.onInk, fontSize: 15, fontWeight: "600" },
});
