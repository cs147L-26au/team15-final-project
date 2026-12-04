import { StyleSheet, TouchableOpacity, View } from "react-native";

import { useThemedStyles } from "../providers/ThemeProvider";
import { type Colors, typography } from "../theme";
import { Text } from "./Typography";

type Props = {
  title: string;
  /** Small text after the title, like a count. */
  detail?: string;
  /** Optional link on the right ("Clear all", "See all"). */
  action?: { label: string; onPress: () => void; hint?: string };
};

/** A section heading with an optional count and link. Whitespace, not boxes, separates sections. */
export default function SectionHeader({ title, detail, action }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
        {detail ? <Text style={styles.detail}>  {detail}</Text> : null}
      </Text>
      {action ? (
        <TouchableOpacity
          accessibilityHint={action.hint}
          accessibilityRole="button"
          hitSlop={10}
          onPress={action.onPress}
          style={styles.action}
        >
          <Text style={styles.actionText}>{action.label}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    row: { alignItems: "baseline", flexDirection: "row", justifyContent: "space-between", gap: 12 },
    title: { ...typography.heading, color: colors.text, flexShrink: 1 },
    detail: { ...typography.caption, color: colors.textSecondary, fontWeight: "500" },
    action: { minHeight: 32, justifyContent: "center" },
    actionText: { ...typography.label, color: colors.link, fontSize: 13 },
  });
