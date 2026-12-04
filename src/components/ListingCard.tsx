import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ComponentProps, ReactNode } from "react";
import { Image, StyleSheet, TouchableOpacity, useWindowDimensions, View } from "react-native";

import { listingVisual } from "../lib/categories";
import { cardDetail, shortAgo, type Status } from "../lib/listing-display";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";
import { categoryTints, type Colors, radius, space, typography } from "../theme";
import CategoryArt from "./illustrations/CategoryArt";
import SaveListingButton from "./SaveListingButton";
import StatusPill from "./StatusPill";
import { Text } from "./Typography";

export type ListingCardData = {
  id: string;
  name: string;
  priceCents: number;
  statusLabel: Status;
  tags: string[];
  imageUrl: string | null;
  /** Public pickup spot name, when the listing has one. */
  pickupName?: string | null;
  /** When it was posted, for "3d" when there's no pickup spot to show. */
  postedAt?: string | null;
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
  /** A different control for the photo's corner, e.g. remove from a collection. Use CardCornerButton. */
  corner?: ReactNode;
};

/** A small round button for a card's photo corner, matching the save button. */
export function CardCornerButton({
  icon,
  label,
  onPress,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <TouchableOpacity accessibilityLabel={label} accessibilityRole="button" hitSlop={8} onPress={onPress} style={styles.cornerBtn}>
      <Ionicons color={colors.text} name={icon} size={16} />
    </TouchableOpacity>
  );
}

/**
 * One listing in a two-column grid (Browse, a seller's page). Photo first, at 4:5;
 * then price, name and one quiet line. Status shows only when it isn't Available.
 */
export default function ListingCard({ listing: l, showSave = false, initialSaved, isMine = false, corner }: Props) {
  const { scheme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const cardWidth = Math.floor((width - space.screen * 2 - space.grid) / 2);
  const visual = listingVisual(l.tags);
  const detail = cardDetail(l.tags, l.pickupName, shortAgo(l.postedAt));
  const unavailable = l.statusLabel !== "Available";

  return (
    <View style={{ width: cardWidth }}>
      <TouchableOpacity
        accessibilityLabel={`${l.name}, ${formatPrice(l.priceCents)}${unavailable ? `, ${l.statusLabel}` : ""}${isMine ? ", your listing" : ""}${detail ? `, ${detail}` : ""}`}
        accessibilityRole="button"
        activeOpacity={0.85}
        onPress={() => router.push({ pathname: "/item-detail", params: { id: l.id } })}
      >
        <View style={styles.photoWrap}>
          {l.imageUrl ? (
            <Image source={{ uri: l.imageUrl }} style={[styles.photo, l.statusLabel === "Sold" && styles.photoSold]} />
          ) : (
            <View style={[styles.photo, styles.placeholder, { backgroundColor: categoryTints[scheme][visual.tint] }]}>
              <CategoryArt art={visual.art} size={Math.round(cardWidth * 0.36)} />
            </View>
          )}
          {unavailable ? (
            <View style={styles.status}>
              <StatusPill status={l.statusLabel} />
            </View>
          ) : null}
          {isMine ? (
            <View style={styles.mine}>
              <Text style={styles.mineText}>Yours</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.price}>{formatPrice(l.priceCents)}</Text>
        <Text numberOfLines={1} style={styles.name}>{l.name}</Text>
        {detail ? <Text numberOfLines={1} style={styles.detail}>{detail}</Text> : null}
      </TouchableOpacity>
      {corner ? (
        <View style={styles.save}>{corner}</View>
      ) : showSave ? (
        <View style={styles.save}>
          <SaveListingButton compact initialSaved={initialSaved} listingId={l.id} />
        </View>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    photoWrap: { borderRadius: radius.md, overflow: "hidden" },
    photo: { aspectRatio: 4 / 5, backgroundColor: colors.placeholder, width: "100%" },
    photoSold: { opacity: 0.55 },
    placeholder: { alignItems: "center", justifyContent: "center" },
    status: { bottom: 8, left: 8, position: "absolute" },
    save: { position: "absolute", right: 8, top: 8 },
    cornerBtn: {
      alignItems: "center",
      backgroundColor: colors.background,
      borderRadius: 16,
      height: 32,
      justifyContent: "center",
      shadowColor: "#000000",
      shadowOffset: { height: 1, width: 0 },
      shadowOpacity: 0.12,
      shadowRadius: 3,
      width: 32,
      elevation: 2,
    },
    mine: {
      backgroundColor: colors.ink,
      borderRadius: radius.pill,
      justifyContent: "center",
      minHeight: 24,
      paddingHorizontal: 9,
      position: "absolute",
      right: 8,
      top: 8,
    },
    mineText: { ...typography.label, color: colors.onInk },
    price: { ...typography.price, color: colors.text, marginTop: 8 },
    name: { ...typography.listingTitle, color: colors.text, marginTop: 1 },
    detail: { ...typography.caption, color: colors.textSecondary, fontSize: 12, marginTop: 1 },
  });
