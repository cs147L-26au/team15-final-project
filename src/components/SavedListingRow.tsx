import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";

import { formatListingPrice, type SavedListing } from "../lib/collections";
import type { Status } from "../lib/listing-display";
import StatusPill from "./StatusPill";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

const STATUS_LABEL: Record<string, Status> = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
};

type Props = {
  listing: SavedListing;
  imageUrl: string | null;
  onPress: () => void;
  /** Action on the right, such as unsave or remove from collection. */
  action?: ReactNode;
};

export default function SavedListingRow({ listing, imageUrl, onPress, action }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <TouchableOpacity
        accessibilityHint="Opens the listing"
        accessibilityLabel={`${listing.name}, ${formatListingPrice(listing.priceCents)}, ${STATUS_LABEL[listing.status] ?? "Available"}`}
        accessibilityRole="button"
        activeOpacity={0.8}
        onPress={onPress}
        style={styles.main}
      >
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.thumb} />
        ) : (
          <View style={[styles.thumb, styles.thumbEmpty]}>
            <Ionicons color={colors.textMuted} name="image-outline" size={22} />
          </View>
        )}
        <View style={styles.info}>
          <Text numberOfLines={1} style={styles.name}>{listing.name}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatListingPrice(listing.priceCents)}</Text>
            <StatusPill status={STATUS_LABEL[listing.status] ?? "Available"} />
          </View>
        </View>
      </TouchableOpacity>
      {action}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  row: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    paddingVertical: 10,
  },
  main: { alignItems: "center", flex: 1, flexDirection: "row", gap: 12 },
  thumb: { backgroundColor: colors.surfaceStrong, borderRadius: 12, height: 64, width: 64 },
  thumbEmpty: { alignItems: "center", justifyContent: "center" },
  info: { flex: 1, gap: 4 },
  name: { color: colors.text, fontSize: 15, fontWeight: "600" },
  priceRow: { alignItems: "center", flexDirection: "row", gap: 6 },
  price: { color: colors.text, fontSize: 14, fontWeight: "600" },
});
