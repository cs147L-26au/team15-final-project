import { Image, StyleSheet, View } from "react-native";

import { listingVisual } from "../lib/categories";
import { useTheme } from "../providers/ThemeProvider";
import { categoryTints, radius } from "../theme";
import CategoryArt from "./illustrations/CategoryArt";

type Props = {
  uri?: string | null;
  /** Picks the drawing and tint when there's no photo. */
  tags?: readonly string[];
  size?: number;
  /** Dims the photo, for sold or finished items. */
  dimmed?: boolean;
};

/** A small square listing photo for rows (offers, purchases, alerts, saved), with the category drawing as fallback. */
export default function ListingThumb({ uri, tags = [], size = 56, dimmed = false }: Props) {
  const { colors, scheme } = useTheme();
  const visual = listingVisual(tags);
  const box = { borderRadius: size >= 56 ? radius.md : radius.sm, height: size, width: size };
  if (uri) {
    return (
      <Image
        accessibilityIgnoresInvertColors
        source={{ uri }}
        style={[box, { backgroundColor: colors.placeholder }, dimmed && styles.dimmed]}
      />
    );
  }
  return (
    <View style={[box, styles.fallback, { backgroundColor: categoryTints[scheme][visual.tint] }]}>
      <CategoryArt art={visual.art} size={size * 0.56} />
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: "center", justifyContent: "center" },
  dimmed: { opacity: 0.55 },
});
