import { StyleSheet, TouchableOpacity, View } from "react-native";

import { categoryVisual } from "../lib/categories";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";
import { categoryTints, type Colors, typography } from "../theme";
import CategoryArt from "./illustrations/CategoryArt";
import { Text } from "./Typography";

type Props = {
  /** Tag name, or null for All. */
  tag: string | null;
  selected: boolean;
  onPress: () => void;
};

/** A category as a tinted circle with a small drawing and its name underneath. Selected gets a Cardinal ring. */
export default function CategoryCircle({ tag, selected, onPress }: Props) {
  const { scheme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const visual = categoryVisual(tag);
  const label = tag ?? "All";
  return (
    <TouchableOpacity
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      activeOpacity={0.75}
      onPress={onPress}
      style={styles.item}
    >
      <View style={[styles.ring, selected && styles.ringSelected]}>
        <View style={[styles.circle, { backgroundColor: categoryTints[scheme][visual.tint] }]}>
          <CategoryArt art={visual.art} size={30} />
        </View>
      </View>
      <Text numberOfLines={1} style={[styles.label, selected && styles.labelSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    item: { alignItems: "center", gap: 6, width: 74 },
    // The ring sits 2pt outside the circle so selection never covers the drawing.
    ring: { borderColor: "transparent", borderRadius: 32, borderWidth: 2, padding: 2 },
    ringSelected: { borderColor: colors.accent },
    circle: { alignItems: "center", borderRadius: 26, height: 52, justifyContent: "center", width: 52 },
    label: { ...typography.label, color: colors.textSecondary, fontWeight: "500", maxWidth: 74 },
    labelSelected: { color: colors.link, fontWeight: "700" },
  });
