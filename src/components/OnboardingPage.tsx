import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { expressive, radius, space, typography } from "../theme";
import { Text } from "./Typography";
import Wordmark from "./Wordmark";

type Props = {
  /** A deep Expressive ground: expressive.cardinal, .green, .charcoal or .burgundy. */
  ground: string;
  art: ReactNode;
  eyebrow?: string;
  title: string;
  body: string;
  step: number;
  total: number;
  primaryLabel: string;
  onPrimary: () => void;
  onClose: () => void;
};

/**
 * One page of the Selli Expressive welcome: full-bleed color, white wordmark, one big
 * illustration, one idea, and an inverted white button. Same colors in light and dark mode.
 */
export default function OnboardingPage({ ground, art, eyebrow, title, body, step, total, primaryLabel, onPrimary, onClose }: Props) {
  return (
    <SafeAreaView edges={["top", "bottom"]} style={[styles.page, { backgroundColor: ground }]}>
      <StatusBar style="light" />
      <View style={styles.top}>
        <Wordmark size={22} tone="inverse" />
        <TouchableOpacity accessibilityLabel="Close" accessibilityRole="button" hitSlop={8} onPress={onClose} style={styles.close}>
          <Ionicons color={expressive.onGround} name="close" size={24} />
        </TouchableOpacity>
      </View>

      <View style={styles.art}>{art}</View>

      <View style={styles.copy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
      </View>

      <View accessibilityLabel={`Step ${step} of ${total}`} accessible style={styles.dots}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.dot, i + 1 === step && styles.dotActive]} />
        ))}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={onPrimary}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        <Text style={[styles.buttonText, { color: ground }]}>{primaryLabel}</Text>
        <Ionicons color={ground} name="arrow-forward" size={18} />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: space.xl },
  top: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", minHeight: 48 },
  close: { alignItems: "flex-end", justifyContent: "center", minHeight: 44, minWidth: 44 },
  art: { alignItems: "center", flex: 1, justifyContent: "center" },
  copy: { gap: 10 },
  eyebrow: { ...typography.eyebrow, color: expressive.onGroundSoft },
  title: { ...typography.display, color: expressive.onGround },
  body: { ...typography.body, color: expressive.onGroundSoft, fontSize: 16, lineHeight: 23 },
  dots: { alignSelf: "center", flexDirection: "row", gap: 6, marginBottom: space.md, marginTop: space.xl },
  dot: { backgroundColor: "rgba(255,255,255,0.4)", borderRadius: 3, height: 6, width: 6 },
  dotActive: { backgroundColor: expressive.onGround, width: 20 },
  button: {
    alignItems: "center",
    backgroundColor: expressive.onGround,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    marginBottom: space.xs,
    minHeight: 54,
  },
  buttonPressed: { opacity: 0.88 },
  buttonText: { fontSize: 17, fontWeight: "800", letterSpacing: -0.2 },
});
