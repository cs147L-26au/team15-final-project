import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "./Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import { MAX_REPORT_DETAILS, REPORT_REASONS, submitReport, type ReportReason, type ReportSubject } from "../lib/reports";
import { supabase } from "../lib/supabase";
import { useAccessibility, useSheetAnimation } from "../providers/AccessibilityProvider";
import { type Colors } from "../theme";
import { KeyboardDoneBar } from "./KeyboardDoneBar";
import { Button, ErrorMessage } from "./ui";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Props = {
  visible: boolean;
  /** "this listing" or the seller's first name. */
  subjectLabel: string;
  subject: ReportSubject;
  onClose: () => void;
};

/** Report a listing or a seller for breaking the community norms. */
export default function ReportSheet({ visible, subjectLabel, subject, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const sheetAnimation = useSheetAnimation();
  const { announce } = useAccessibility();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Start fresh each time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setReason(null);
    setDetails("");
    setError(null);
    setSent(false);
  }, [visible]);

  async function send() {
    if (!reason) {
      setError("Choose what's wrong.");
      return;
    }
    setIsSending(true);
    setError(null);
    try {
      await submitReport(supabase, subject, reason, details);
      setSent(true);
      announce("Report sent");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not send your report. Try again.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Modal animationType={sheetAnimation} onRequestClose={onClose} transparent visible={visible}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <SafeAreaView accessibilityViewIsModal edges={["bottom"]} style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {sent ? "Report sent" : `Report ${subjectLabel}`}
            </Text>
            <TouchableOpacity accessibilityLabel="Close" accessibilityRole="button" onPress={onClose} style={styles.close}>
              <Ionicons color={colors.text} name="close" size={24} />
            </TouchableOpacity>
          </View>

          {sent ? (
            <View style={styles.body}>
              <Text style={styles.text}>
                Thanks for letting us know. The Selli team reviews every report. The person you reported isn't told who
                sent it.
              </Text>
              <Button onPress={onClose}>Done</Button>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
              <Text style={styles.text}>What's wrong? Reports are private.</Text>
              <View accessibilityLabel="Reason" accessibilityRole="radiogroup" style={styles.reasons}>
                {REPORT_REASONS.map((option) => {
                  const selected = reason === option.value;
                  return (
                    <TouchableOpacity
                      accessibilityHint={option.hint}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      key={option.value}
                      onPress={() => setReason(option.value)}
                      style={[styles.reason, selected && styles.reasonSelected]}
                    >
                      <Ionicons
                        color={selected ? colors.link : colors.textMuted}
                        name={selected ? "radio-button-on" : "radio-button-off"}
                        size={20}
                      />
                      <View style={styles.flex}>
                        <Text style={styles.reasonLabel}>{option.label}</Text>
                        <Text style={styles.reasonHint}>{option.hint}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.label}>
                Details <Text style={styles.hint}>{reason === "other" ? "required" : "optional"}</Text>
              </Text>
              <TextInput
                accessibilityLabel={reason === "other" ? "Details, required" : "Details, optional"}
                inputAccessoryViewID="report-keyboard"
                maxLength={MAX_REPORT_DETAILS}
                multiline
                onChangeText={setDetails}
                placeholder="What happened?"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                value={details}
              />
              {error ? <ErrorMessage message={error} /> : null}
              <Button loading={isSending} onPress={() => void send()}>
                Send report
              </Button>
            </ScrollView>
          )}
        </SafeAreaView>
        <KeyboardDoneBar nativeID="report-keyboard" placement="inline" />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { backgroundColor: colors.backdrop, flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "90%",
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  handle: { alignSelf: "center", backgroundColor: colors.border, borderRadius: 3, height: 5, marginBottom: 8, width: 40 },
  header: { alignItems: "center", flexDirection: "row" },
  title: { color: colors.text, flex: 1, fontSize: 18, fontWeight: "700" },
  close: { alignItems: "center", justifyContent: "center", minHeight: 44, minWidth: 44 },
  body: { gap: 12, paddingBottom: 16 },
  text: { color: colors.textSecondary, fontSize: 15, lineHeight: 21 },
  reasons: { gap: 8 },
  reason: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  reasonSelected: { backgroundColor: colors.accentSurface, borderColor: colors.primary },
  reasonLabel: { color: colors.text, fontSize: 15, fontWeight: "600" },
  reasonHint: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  label: { color: colors.text, fontSize: 13, fontWeight: "500" },
  hint: { color: colors.textSecondary, fontSize: 12, fontWeight: "400" },
  input: {
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    minHeight: 88,
    paddingHorizontal: 12,
    paddingTop: 10,
    textAlignVertical: "top",
  },
});
