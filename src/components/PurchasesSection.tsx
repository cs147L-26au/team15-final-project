import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, TouchableOpacity, View } from "react-native";

import { formatCents, needsAction, type OfferSummary, statusLabel } from "../lib/offers";
import { useOffers } from "../providers/OffersProvider";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";
import { type Colors, typography } from "../theme";
import DealProgress from "./DealProgress";
import EmptyState from "./EmptyState";
import { PurchasesArt } from "./illustrations/EmptyArt";
import ListingThumb from "./ListingThumb";
import { Text } from "./Typography";

/** Things you're buying (accepted offers still in progress) and things you've bought. */
export default function PurchasesSection() {
  const styles = useThemedStyles(makeStyles);
  const { offers, viewerId: me } = useOffers();
  const mine = offers.filter((o) => o.buyer_id === me && (o.status === "accepted" || o.status === "completed"));
  const inProgress = mine.filter((o) => o.status === "accepted");
  const past = mine.filter((o) => o.status === "completed");

  if (mine.length === 0) {
    return (
      <EmptyState
        action={{ label: "See your offers", onPress: () => router.push("/offers"), variant: "secondary" }}
        art={<PurchasesArt />}
        body="When a seller accepts your offer, it shows up here until you've both checked off payment and pickup."
        title="No purchases yet"
      />
    );
  }

  return (
    <View style={styles.section}>
      {inProgress.length > 0 ? <Group me={me} offers={inProgress} title="In progress" /> : null}
      {past.length > 0 ? <Group me={me} offers={past} title="Bought" /> : null}
    </View>
  );
}

function Group({ title, offers, me }: { title: string; offers: OfferSummary[]; me: string | null }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View>
      <Text accessibilityRole="header" style={styles.groupTitle}>{title}</Text>
      {offers.map((o) => {
        const urgent = needsAction(o, me);
        const done = o.status === "completed";
        const date = new Date(o.completed_at ?? o.accepted_at ?? o.updated_at).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        });
        return (
          <TouchableOpacity
            accessibilityLabel={`${o.listing?.name ?? "Listing"}, ${formatCents(o.amount_cents)}, ${statusLabel(o, me)}, ${date}`}
            accessibilityRole="button"
            key={o.id}
            onPress={() => router.push({ pathname: "/offer", params: { id: o.id } })}
            style={styles.row}
          >
            <ListingThumb uri={o.listing?.imageUrl} />
            <View style={styles.flex}>
              <View style={styles.rowTop}>
                <Text numberOfLines={1} style={styles.name}>{o.listing?.name ?? "Listing removed"}</Text>
                <Text style={styles.price}>{formatCents(o.amount_cents)}</Text>
              </View>
              {done ? (
                <View style={styles.meta}>
                  <Ionicons color={colors.success} name="checkmark-circle" size={15} />
                  <Text style={styles.done}>Bought {date}</Text>
                </View>
              ) : (
                <View style={styles.meta}>
                  <DealProgress offer={o} />
                  <Text style={[styles.sub, urgent && styles.subUrgent]}>{urgent ? "Your step" : "Their step"}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    flex: { flex: 1, gap: 6 },
    section: { gap: 20 },
    groupTitle: { ...typography.eyebrow, color: colors.textSecondary, marginBottom: 2 },
    row: {
      alignItems: "center",
      borderBottomColor: colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      flexDirection: "row",
      gap: 14,
      paddingVertical: 12,
    },
    rowTop: { alignItems: "baseline", flexDirection: "row", gap: 10 },
    name: { ...typography.bodyStrong, color: colors.text, flex: 1 },
    price: { ...typography.price, color: colors.text },
    meta: { alignItems: "center", flexDirection: "row", gap: 8 },
    sub: { ...typography.label, color: colors.textSecondary },
    subUrgent: { color: colors.link },
    done: { ...typography.label, color: colors.success },
  });
