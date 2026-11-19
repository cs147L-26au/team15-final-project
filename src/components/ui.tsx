import { type ReactNode, useEffect } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from "react-native";

type ButtonProps = {
  children: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
};

export function Button({
  children,
  disabled = false,
  loading = false,
  onPress,
  variant = "primary",
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[`${variant}Button`],
        (pressed || isDisabled) && styles.buttonMuted,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "secondary" ? "#262626" : "#fff"} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            variant === "secondary" && styles.secondaryButtonText,
          ]}
        >
          {children}
        </Text>
      )}
    </Pressable>
  );
}

type FieldProps = TextInputProps & {
  label: string;
};

export function Field({ label, multiline, style, ...props }: FieldProps) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        multiline={multiline}
        placeholderTextColor="#767676"
        style={[styles.input, multiline && styles.multilineInput, style]}
        {...props}
      />
    </View>
  );
}

export function ErrorMessage({ message }: { message: string }) {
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
  return (
    <View style={styles.loader}>
      <ActivityIndicator color="#111111" size="large" />
      <Text style={styles.loaderText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: 10,
    justifyContent: "center",
    minHeight: 50,
    paddingHorizontal: 18,
  },
  primaryButton: {
    backgroundColor: "#111111",
  },
  secondaryButton: {
    backgroundColor: "#f1f0f4",
  },
  dangerButton: {
    backgroundColor: "#b42318",
  },
  buttonMuted: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  secondaryButtonText: {
    color: "#262626",
  },
  fieldGroup: {
    gap: 7,
  },
  label: {
    color: "#111111",
    fontSize: 13,
    fontWeight: "500",
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderColor: "#CFCFCF",
    borderRadius: 10,
    borderWidth: 1,
    color: "#111111",
    fontSize: 15,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  multilineInput: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  errorBox: {
    backgroundColor: "#fef3f2",
    borderColor: "#fecdca",
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
  },
  errorText: {
    color: "#b42318",
    fontSize: 14,
    lineHeight: 20,
  },
  loader: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    flex: 1,
    gap: 12,
    justifyContent: "center",
  },
  loaderText: {
    color: "#5C5C5C",
    fontSize: 15,
  },
});
