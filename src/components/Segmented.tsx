import { Pressable, StyleSheet, View } from "react-native";

import { useThemedStyles } from "../providers/ThemeProvider";
import { type Colors, radius } from "../theme";
import { Text } from "./Typography";

export type SegmentedOption<K extends string> = {
  key: K;
  label: string;
  /** A small count beside the label, e.g. offers that need you. Hidden at 0. */
  badge?: number;
  /** Read instead of the label, e.g. "Buying, 2 need you". */
  accessibilityLabel?: string;
};

type Props<K extends string> = {
  options: readonly SegmentedOption<K>[];
  value: K;
  onChange: (key: K) => void;
  /** "tablist" switches what the screen shows; "radiogroup" picks a setting. */
  role?: "tablist" | "radiogroup";
  accessibilityLabel?: string;
};

/**
 * The one segmented control: a soft track with the chosen option a step darker.
 * Never Cardinal or black, so it stays quieter than the content it switches.
 */
export default function Segmented<K extends string>({ options, value, onChange, role = "tablist", accessibilityLabel }: Props<K>) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View accessibilityLabel={accessibilityLabel} accessibilityRole={role} style={styles.track}>
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityRole={role === "tablist" ? "tab" : "radio"}
            accessibilityState={role === "tablist" ? { selected } : { checked: selected }}
            key={option.key}
            onPress={() => onChange(option.key)}
            style={[styles.option, selected && styles.selected]}
          >
            <Text numberOfLines={1} style={[styles.text, selected && styles.textSelected]}>
              {option.label}
            </Text>
            {option.badge ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{option.badge}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    track: { backgroundColor: colors.surfaceMuted, borderRadius: radius.md, flexDirection: "row", padding: 4 },
    option: {
      alignItems: "center",
      borderRadius: 10,
      flex: 1,
      flexDirection: "row",
      gap: 6,
      justifyContent: "center",
      minHeight: 40,
      paddingHorizontal: 6,
    },
    selected: { backgroundColor: colors.selectedFill },
    text: { color: colors.textSecondary, fontSize: 14, fontWeight: "600", textAlign: "center" },
    textSelected: { color: colors.text },
    badge: {
      alignItems: "center",
      backgroundColor: colors.accent,
      borderRadius: 10,
      justifyContent: "center",
      minWidth: 20,
      paddingHorizontal: 6,
    },
    badgeText: { color: colors.background, fontSize: 12, fontWeight: "700" },
  });
