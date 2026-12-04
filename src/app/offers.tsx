import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import EmptyState from "../components/EmptyState";
import { useGuestSignIn } from "../components/GuestPreviewBanner";
import PriceTagsArt from "../components/illustrations/PriceTagsArt";
import ScreenHeader from "../components/ScreenHeader";
import { Button, ErrorMessage } from "../components/ui";
import {
  currentStatus,
  formatCents,
  isOpen,
  needsAction,
  type OfferSummary,
  statusLabel,
  timeLeftLabel,
} from "../lib/offers";
import { fetchDisplayNames } from "../lib/profile-names";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/AuthProvider";
import { useOffers } from "../providers/OffersProvider";
import { type Colors, fontSize, radius } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Tab = "buying" | "selling";

/** Your offers: the ones you've made (Buying) and the ones on your listings (Selling). */
export default function OffersScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const params = useLocalSearchParams<{ tab?: string }>();
  const { user } = useAuth();
  const { signIn } = useGuestSignIn();
  const { offers, error, isLoading, refresh } = useOffers();
  const [tab, setTab] = useState<Tab>(params.tab === "selling" ? "selling" : "buying");
  const [names, setNames] = useState<Record<string, string>>({});
  const me = user?.id ?? null;

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  // Names of the people on the other side.
  const otherIds = useMemo(() => offers.map((o) => (o.buyer_id === me ? o.seller_id : o.buyer_id)), [offers, me]);
  useEffect(() => {
    void fetchDisplayNames(supabase, otherIds).then(setNames);
  }, [otherIds.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = offers.filter((o) => (tab === "buying" ? o.buyer_id === me : o.seller_id === me));
  const needsYou = mine.filter((o) => needsAction(o, me));
  const active = mine.filter((o) => !needsAction(o, me) && (isOpen(o) || o.status === "accepted"));
  const past = mine.filter((o) => !needsAction(o, me) && !isOpen(o) && o.status !== "accepted");
  const countFor = (t: Tab) =>
    offers.filter((o) => (t === "buying" ? o.buyer_id === me : o.seller_id === me) && needsAction(o, me)).length;

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <ScreenHeader backTo="/(tabs)" inset title="Offers" />
      {!user ? (
        <View style={styles.signedOut}>
          <EmptyState
            action={{ label: "Sign in", onPress: () => void signIn() }}
            art={<PriceTagsArt />}
            body="Make offers on things you want and answer offers on your listings."
            title="Sign in to see offers"
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl onRefresh={() => void refresh()} refreshing={isLoading} tintColor={colors.text} />}
        >
          <View accessibilityRole="tablist" style={styles.segment}>
            {(["buying", "selling"] as const).map((t) => {
              const selected = tab === t;
              const count = countFor(t);
              return (
                <TouchableOpacity
                  accessibilityLabel={`${t === "buying" ? "Buying" : "Selling"}${count ? `, ${count} need you` : ""}`}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  key={t}
                  onPress={() => setTab(t)}
                  style={[styles.segmentOption, selected && styles.segmentSelected]}
                >
                  <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
                    {t === "buying" ? "Buying" : "Selling"}
                  </Text>
                  {count > 0 ? (
                    <View style={[styles.countBadge, selected && styles.countBadgeSelected]}>
                      <Text style={[styles.countText, selected && styles.countTextSelected]}>{count}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          {error ? <ErrorMessage message={error} /> : null}

          {mine.length === 0 && !isLoading ? (
            <EmptyState
              action={
                tab === "buying"
                  ? { label: "Find something", onPress: () => router.navigate("/(tabs)") }
                  : { label: "Sell something", onPress: () => router.push("/add-listing"), variant: "secondary" }
              }
              art={<PriceTagsArt />}
              body={
                tab === "buying"
                  ? "Spot something you like? Make an offer and the seller gets it right away."
                  : "When someone makes an offer on something you're selling, it lands here."
              }
              title="No offers yet."
            />
          ) : null}

          <Section names={names} me={me} offers={needsYou} title="Needs you" />
          <Section names={names} me={me} offers={active} title="In progress" />
          <Section names={names} me={me} offers={past} title="Past" />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Section({
  title,
  offers,
  me,
  names,
}: {
  title: string;
  offers: OfferSummary[];
  me: string | null;
  names: Record<string, string>;
}) {
  const styles = useThemedStyles(makeStyles);
  if (offers.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      {offers.map((o) => (
        <OfferRow key={o.id} me={me} names={names} offer={o} />
      ))}
    </View>
  );
}

function OfferRow({ offer, me, names }: { offer: OfferSummary; me: string | null; names: Record<string, string> }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const buying = offer.buyer_id === me;
  const other = names[buying ? offer.seller_id : offer.buyer_id] ?? (buying ? "Seller" : "Buyer");
  const label = statusLabel(offer, me);
  const urgent = needsAction(offer, me);
  const open = isOpen(offer);
  const status = currentStatus(offer);

  return (
    <TouchableOpacity
      accessibilityLabel={`${offer.listing?.name ?? "Listing"}, ${formatCents(offer.amount_cents)}, ${buying ? "from you to" : "from"} ${other}, ${label}${open ? `, ${timeLeftLabel(offer.expires_at)}` : ""}`}
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/offer", params: { id: offer.id } })}
      style={styles.row}
    >
      <View style={styles.rowMain}>
        <View style={styles.rowTop}>
          <Text numberOfLines={1} style={styles.rowTitle}>{offer.listing?.name ?? "Listing removed"}</Text>
          <Text style={styles.rowPrice}>{formatCents(offer.amount_cents)}</Text>
        </View>
        <Text numberOfLines={1} style={styles.rowSub}>
          {buying ? `To ${other}` : `From ${other}`}
          {open ? ` · ${timeLeftLabel(offer.expires_at)}` : ""}
        </Text>
        <View style={[styles.pill, urgent ? styles.pillUrgent : status === "completed" ? styles.pillDone : null]}>
          <Text style={[styles.pillText, urgent && styles.pillTextUrgent]}>{label}</Text>
        </View>
      </View>
      <Ionicons color={colors.textMuted} name="chevron-forward" size={18} />
    </TouchableOpacity>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 16, paddingBottom: 40 },
  signedOut: { flex: 1, justifyContent: "center", padding: 20, paddingBottom: 80 },
  segment: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    flexDirection: "row",
    padding: 4,
  },
  segmentOption: {
    alignItems: "center",
    borderRadius: 10,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 40,
  },
  // Same as the tabs on Me: a step darker than the bar's gray, not the accent color.
  segmentSelected: { backgroundColor: colors.selectedFill },
  segmentText: { color: colors.textSecondary, fontSize: 15, fontWeight: "600" },
  segmentTextSelected: { color: colors.text },
  countBadge: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 10,
    justifyContent: "center",
    minWidth: 20,
    paddingHorizontal: 6,
  },
  countBadgeSelected: {},
  countText: { color: colors.onPrimary, fontSize: 12, fontWeight: "700" },
  countTextSelected: {},
  section: { gap: 8 },
  sectionTitle: { color: colors.text, fontSize: fontSize.title, fontWeight: "600" },
  row: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: 14,
  },
  rowMain: { flex: 1, gap: 4 },
  rowTop: { alignItems: "flex-start", flexDirection: "row", gap: 10 },
  rowTitle: { color: colors.text, flex: 1, fontSize: 15, fontWeight: "600" },
  rowPrice: { color: colors.text, fontSize: 15, fontWeight: "700" },
  rowSub: { color: colors.textSecondary, fontSize: 13 },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: colors.surfaceMuted,
    borderRadius: 11,
    marginTop: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pillUrgent: { backgroundColor: colors.accentSurface },
  pillDone: { backgroundColor: colors.successSurface },
  pillText: { color: colors.textSecondary, fontSize: 12, fontWeight: "600" },
  pillTextUrgent: { color: colors.link },
  emptyState: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    gap: 8,
    padding: 24,
  },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "600", textAlign: "center" },
  empty: { color: colors.textSecondary, fontSize: fontSize.caption, lineHeight: 20, textAlign: "center" },
});
