import { Ionicons } from "@expo/vector-icons";
import { type ReactNode, useEffect } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  type StyleProp,
  type TextInputProps,
  View,
  type ViewStyle,
} from "react-native";
import { Text, TextInput } from "./Typography";

import { type Colors, fontSize, radius, size } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type ButtonProps = {
  children: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
  /** Icon before the label. */
  icon?: keyof typeof Ionicons.glyphMap;
  /** "compact" is a 40pt pill for actions that sit beside a heading, like "+ Sell". */
  size?: "regular" | "compact";
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * The app's button. Primary is near-black (light in dark mode), secondary is outlined.
 * Regular buttons are 50pt tall with 12pt corners; compact ones are 40pt pills.
 */
export function Button({
  children,
  disabled = false,
  loading = false,
  onPress,
  variant = "primary",
  icon,
  accessibilityHint,
  style,
  size: buttonSize = "regular",
}: ButtonProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const isDisabled = disabled || loading;
  const textColor = variant === "secondary" ? colors.text : variant === "danger" ? colors.onFill : colors.onPrimary;

  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[`${variant}Button`],
        buttonSize === "compact" && styles.compactButton,
        pressed && !isDisabled && styles.buttonPressed,
        isDisabled && styles.buttonMuted,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <View style={styles.buttonContent}>
          {icon ? <Ionicons color={textColor} name={icon} size={buttonSize === "compact" ? 18 : 20} /> : null}
          <Text style={[styles.buttonText, buttonSize === "compact" && styles.compactText, { color: textColor }]}>
            {children}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

type FieldProps = TextInputProps & {
  label: string;
};

export function Field({ label, multiline, style, ...props }: FieldProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        multiline={multiline}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, multiline && styles.multilineInput, style]}
        {...props}
      />
    </View>
  );
}

export function ErrorMessage({ message }: { message: string }) {
  const styles = useThemedStyles(makeStyles);
  // Screen readers don't notice text that appears on its own: speak it (iOS) or
  // mark it live (Android) so errors are heard as soon as they show up.
  useEffect(() => {
    if (Platform.OS === "ios" && message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  return (
    <View accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.errorBox}>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function FullScreenLoader({ label }: { label: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.loader}>
      <ActivityIndicator color={colors.text} size="large" />
      <Text style={styles.loaderText}>{label}</Text>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: radius.md,
    justifyContent: "center",
    minHeight: size.button,
    paddingHorizontal: 18,
  },
  buttonContent: { alignItems: "center", flexDirection: "row", gap: 6 },
  primaryButton: { backgroundColor: colors.primary },
  secondaryButton: { backgroundColor: colors.background, borderColor: colors.borderStrong, borderWidth: 1 },
  dangerButton: { backgroundColor: colors.dangerFill },
  compactButton: { borderRadius: radius.pill, minHeight: 40, paddingHorizontal: 16 },
  buttonPressed: { opacity: 0.82 },
  buttonMuted: { opacity: 0.5 },
  buttonText: { fontSize: 16, fontWeight: "700", letterSpacing: -0.1 },
  compactText: { fontSize: 15 },
  fieldGroup: { gap: 7 },
  label: { color: colors.text, fontSize: fontSize.caption, fontWeight: "500" },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    fontSize: fontSize.body,
    minHeight: size.touch,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  multilineInput: { minHeight: 120, textAlignVertical: "top" },
  errorBox: {
    backgroundColor: colors.dangerSurface,
    borderColor: colors.dangerBorder,
    borderRadius: radius.sm,
    borderWidth: 1,
    padding: 12,
  },
  errorText: { color: colors.danger, fontSize: fontSize.callout, lineHeight: 20 },
  loader: { alignItems: "center", backgroundColor: colors.background, flex: 1, gap: 12, justifyContent: "center" },
  loaderText: { color: colors.textSecondary, fontSize: fontSize.body },
});
