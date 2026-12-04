import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, StyleSheet, type StyleProp, View, type ViewStyle } from "react-native";

import { useTheme, useThemedStyles } from "../providers/ThemeProvider";
import { type Colors, radius } from "../theme";
import { Text } from "./Typography";

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** "add" draws the dashed chip used to start something new (a tag, an alert). */
  variant?: "default" | "add";
  icon?: ComponentProps<typeof Ionicons>["name"];
  /** "radio" for one-of-many groups, "checkbox" for pick-any groups. */
  role?: "button" | "radio" | "checkbox";
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Replaces the label, e.g. an inline text field inside an "add" chip. */
  children?: ReactNode;
};

/**
 * The one chip style: a soft fill, and Cardinal fill, outline and text when selected.
 * Used for filters, tags, condition, and alert suggestions.
 */
export default function Chip({
  label,
  selected = false,
  onPress,
  variant = "default",
  icon,
  role = "button",
  accessibilityLabel,
  accessibilityHint,
  disabled,
  style,
  children,
}: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const isAdd = variant === "add";
  const textColor = selected ? colors.link : colors.text;
  const state = role === "button" ? { disabled } : { checked: selected, disabled };
  // A chip that holds its own controls (an inline text field) is a plain container.
  if (children && !onPress) {
    return <View style={[styles.chip, isAdd && styles.add, style]}>{children}</View>;
  }
  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole={role}
      accessibilityState={state}
      disabled={disabled || !onPress}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        isAdd && styles.add,
        selected && styles.selected,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon ? <Ionicons color={textColor} name={icon} size={15} /> : null}
      {children ?? <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>}
    </Pressable>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    chip: {
      alignItems: "center",
      backgroundColor: colors.surfaceMuted,
      borderColor: colors.surfaceMuted,
      borderRadius: radius.pill,
      borderWidth: 1.5,
      flexDirection: "row",
      gap: 5,
      justifyContent: "center",
      minHeight: 36,
      paddingHorizontal: 14,
    },
    add: { backgroundColor: colors.background, borderColor: colors.borderStrong, borderStyle: "dashed", borderWidth: 1 },
    selected: { backgroundColor: colors.accentSurface, borderColor: colors.accent },
    pressed: { opacity: 0.75 },
    text: { color: colors.text, fontSize: 14, fontWeight: "500" },
    textSelected: { color: colors.link, fontWeight: "700" },
  });
