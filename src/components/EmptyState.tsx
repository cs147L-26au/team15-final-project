import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useThemedStyles } from "../providers/ThemeProvider";
import { type Colors, typography } from "../theme";
import { Text } from "./Typography";
import { Button } from "./ui";

type Props = {
  /** One illustration from components/illustrations. */
  art: ReactNode;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void; variant?: "primary" | "secondary" };
};

/** One illustration, a short headline, one sentence, and an action when there's a next step. No gray box. */
export default function EmptyState({ art, title, body, action }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.wrap}>
      {art}
      <View style={styles.copy}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
      </View>
      {action ? (
        <Button onPress={action.onPress} size="compact" variant={action.variant ?? "primary"}>
          {action.label}
        </Button>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    wrap: { alignItems: "center", gap: 16, paddingHorizontal: 12, paddingVertical: 24 },
    copy: { alignItems: "center", gap: 6, maxWidth: 300 },
    title: { ...typography.heading, color: colors.text, textAlign: "center" },
    body: { ...typography.body, color: colors.textSecondary, textAlign: "center" },
  });
