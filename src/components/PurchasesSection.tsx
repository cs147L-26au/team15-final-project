import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";

import { formatCents, needsAction, type OfferSummary, statusLabel } from "../lib/offers";
import { useAuth } from "../providers/AuthProvider";
import { useOffers } from "../providers/OffersProvider";
import { type Colors, fontSize, radius } from "../theme";
import { Button } from "./ui";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

/** Things you're buying (accepted offers still in progress) and things you've bought. */
export default function PurchasesSection() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { user } = useAuth();
  const { offers } = useOffers();
  const me = user?.id ?? null;
  const mine = offers.filter((o) => o.buyer_id === me && (o.status === "accepted" || o.status === "completed"));
  const inProgress = mine.filter((o) => o.status === "accepted");
  const past = mine.filter((o) => o.status === "completed");

  if (mine.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Ionicons color={colors.textSecondary} name="bag-check-outline" size={32} />
        <Text style={styles.emptyTitle}>No purchases yet</Text>
        <Text style={styles.emptyText}>
          When a seller accepts your offer, the purchase shows up here until you've both checked off payment and pickup.
        </Text>
        <Button onPress={() => router.push("/offers")} variant="secondary">
          See your offers
        </Button>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      {inProgress.length > 0 ? <Group me={me} offers={inProgress} title="In progress" /> : null}
      {past.length > 0 ? <Group me={me} offers={past} title="Past purchases" /> : null}
    </View>
  );
}

function Group({ title, offers, me }: { title: string; offers: OfferSummary[]; me: string | null }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.groupTitle}>{title}</Text>
      {offers.map((o) => {
        const urgent = needsAction(o, me);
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
            <View style={styles.flex}>
              <View style={styles.rowTop}>
                <Text numberOfLines={1} style={styles.name}>{o.listing?.name ?? "Listing removed"}</Text>
                <Text style={styles.price}>{formatCents(o.amount_cents)}</Text>
              </View>
              <Text style={[styles.sub, urgent && styles.subUrgent]}>
                {statusLabel(o, me)} · {date}
              </Text>
            </View>
            <Ionicons color={colors.textMuted} name="chevron-forward" size={18} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  flex: { flex: 1 },
  section: { gap: 16 },
  group: { gap: 8 },
  groupTitle: { color: colors.text, fontSize: fontSize.title, fontWeight: "600" },
  row: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 60,
    paddingVertical: 10,
  },
  rowTop: { alignItems: "flex-start", flexDirection: "row", gap: 10 },
  name: { color: colors.text, flex: 1, fontSize: fontSize.body, fontWeight: "600" },
  price: { color: colors.text, fontSize: fontSize.body, fontWeight: "700" },
  sub: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  subUrgent: { color: colors.link, fontWeight: "600" },
  emptyState: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    gap: 8,
    padding: 24,
  },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "600", textAlign: "center" },
  emptyText: { color: colors.textSecondary, fontSize: fontSize.caption, lineHeight: 20, textAlign: "center" },
});
