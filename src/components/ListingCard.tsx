import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ComponentProps } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { listingIconName, tagSummary, type Status } from "../lib/listing-display";
import SaveListingButton from "./SaveListingButton";
import StatusPill from "./StatusPill";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

export type ListingCardData = {
  id: string;
  name: string;
  priceCents: number;
  statusLabel: Status;
  tags: string[];
  imageUrl: string | null;
};

export function formatPrice(cents: number) {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

type Props = {
  listing: ListingCardData;
  /** Show the bookmark button. Leave out on your own listings. */
  showSave?: boolean;
  initialSaved?: boolean;
  /** Your own listing: marked "Yours" in the photo's corner. */
  isMine?: boolean;
};

/** One listing in a two-column grid (Browse, a seller's page). */
export default function ListingCard({ listing: l, showSave = false, initialSaved, isMine = false }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tagLabel = tagSummary(l.tags);

  return (
    <View style={styles.item}>
      <TouchableOpacity
        accessibilityLabel={`${l.name}, ${formatPrice(l.priceCents)}, ${l.statusLabel}${isMine ? ", your listing" : ""}${l.tags.length ? `, ${l.tags.join(", ")}` : ""}`}
        accessibilityRole="button"
        activeOpacity={0.8}
        onPress={() => router.push({ pathname: "/item-detail", params: { id: l.id } })}
      >
        <View>
          {l.imageUrl ? (
            <Image source={{ uri: l.imageUrl }} style={styles.photo} />
          ) : (
            <View style={[styles.photo, styles.photoEmpty]}>
              <Ionicons
                color={colors.textMuted}
                name={listingIconName(l.tags) as ComponentProps<typeof Ionicons>["name"]}
                size={28}
              />
            </View>
          )}
          {isMine ? (
            <View style={styles.mine}>
              <Text style={styles.mineText}>Yours</Text>
            </View>
          ) : null}
          {/* The tag sits on the photo so cards don't get taller. */}
          {tagLabel ? (
            <View style={styles.tag}>
              <Text numberOfLines={1} style={styles.tagText}>{tagLabel}</Text>
            </View>
          ) : null}
        </View>
        <Text numberOfLines={1} style={styles.name}>{l.name}</Text>
        <View style={styles.row}>
          <Text style={styles.price}>{formatPrice(l.priceCents)}</Text>
          <StatusPill status={l.statusLabel} />
        </View>
      </TouchableOpacity>
      {showSave ? (
        <View style={styles.save}>
          <SaveListingButton compact initialSaved={initialSaved} listingId={l.id} />
        </View>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  item: { width: "47%" },
  photo: { height: 112, backgroundColor: colors.surfaceStrong, borderRadius: 12 },
  photoEmpty: { alignItems: "center", justifyContent: "center", backgroundColor: colors.placeholder },
  save: { position: "absolute", top: 6, right: 6 },
  // Bottom-left of the photo, clear of the save button at top right.
  tag: {
    position: "absolute",
    bottom: 6,
    left: 6,
    maxWidth: "80%",
    minHeight: 22,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: colors.overlay,
  },
  mine: {
    position: "absolute",
    top: 6,
    right: 6,
    minHeight: 22,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: colors.ink,
  },
  mineText: { fontSize: 12, fontWeight: "600", color: colors.onInk },
  tagText: { fontSize: 12, fontWeight: "500", color: colors.text },
  name: { fontSize: 14, fontWeight: "500", marginTop: 6, color: colors.text },
  row: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  price: { fontSize: 14, fontWeight: "600", color: colors.text },
});
