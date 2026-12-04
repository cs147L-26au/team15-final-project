import { Ionicons } from "@expo/vector-icons";
import type { Href } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";

import { goBack } from "../lib/navigation";
import { type Colors, fontSize, size } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Props = {
  title: string;
  /** Where Back goes when there's nothing to go back to (after a reload or from a link). */
  backTo: Href;
  /** Optional action on the right, e.g. an options button. */
  right?: ReactNode;
  /** Horizontal padding, for screens whose content isn't already padded. */
  inset?: boolean;
};

/** Top bar for screens opened from another screen: Back, then the title. */
export default function ScreenHeader({ title, backTo, right, inset = false }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.bar, inset && styles.inset]}>
      <TouchableOpacity
        accessibilityLabel="Back"
        accessibilityRole="button"
        onPress={() => goBack(backTo)}
        style={styles.back}
      >
        <Ionicons color={colors.text} name="chevron-back" size={22} />
      </TouchableOpacity>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </Text>
      {right}
    </View>
  );
}

/** A 44pt icon button sized to sit on the right of a ScreenHeader. */
export function HeaderIconButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <TouchableOpacity accessibilityLabel={label} accessibilityRole="button" onPress={onPress} style={styles.action}>
      <Ionicons color={colors.text} name={icon} size={22} />
    </TouchableOpacity>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  bar: { alignItems: "center", flexDirection: "row", gap: 4, minHeight: size.touch },
  inset: { paddingHorizontal: 20 },
  back: { alignItems: "flex-start", height: size.touch, justifyContent: "center", width: size.touch },
  title: { color: colors.text, flex: 1, fontSize: fontSize.title, fontWeight: "600" },
  action: { alignItems: "flex-end", height: size.touch, justifyContent: "center", width: size.touch },
});
