import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import DealProgress from "../components/DealProgress";
import EmptyState from "../components/EmptyState";
import ListingThumb from "../components/ListingThumb";
import Segmented from "../components/Segmented";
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
import { PREVIEW_SELLERS } from "../lib/preview-data";
import { fetchDisplayNames } from "../lib/profile-names";
import { supabase } from "../lib/supabase";
import { useOffers } from "../providers/OffersProvider";
import { type Colors, typography } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Tab = "buying" | "selling";

/** Your offers: the ones you've made (Buying) and the ones on your listings (Selling). */
export default function OffersScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const params = useLocalSearchParams<{ tab?: string }>();
  const { signIn } = useGuestSignIn();
  const { offers, error, isLoading, refresh, viewerId, isFixture } = useOffers();
  const [tab, setTab] = useState<Tab>(params.tab === "selling" ? "selling" : "buying");
  const [names, setNames] = useState<Record<string, string>>({});
  const me = viewerId;

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  // Names of the people on the other side.
  const otherIds = useMemo(() => offers.map((o) => (o.buyer_id === me ? o.seller_id : o.buyer_id)), [offers, me]);
  useEffect(() => {
    if (isFixture) {
      setNames(Object.fromEntries(PREVIEW_SELLERS.map((p) => [p.id, p.name])));
      return;
    }
    void fetchDisplayNames(supabase, otherIds).then(setNames);
  }, [otherIds.join("|"), isFixture]); // eslint-disable-line react-hooks/exhaustive-deps

  const mine = offers.filter((o) => (tab === "buying" ? o.buyer_id === me : o.seller_id === me));
  const needsYou = mine.filter((o) => needsAction(o, me));
  const active = mine.filter((o) => !needsAction(o, me) && (isOpen(o) || o.status === "accepted"));
  const past = mine.filter((o) => !needsAction(o, me) && !isOpen(o) && o.status !== "accepted");
  const countFor = (t: Tab) =>
    offers.filter((o) => (t === "buying" ? o.buyer_id === me : o.seller_id === me) && needsAction(o, me)).length;

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <ScreenHeader backTo="/(tabs)" inset title="Offers" />
      {!me ? (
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
          <Segmented
            onChange={setTab}
            options={(["buying", "selling"] as const).map((t) => {
              const count = countFor(t);
              const label = t === "buying" ? "Buying" : "Selling";
              return { key: t, label, badge: count, accessibilityLabel: `${label}${count ? `, ${count} need you` : ""}` };
            })}
            value={tab}
          />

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
              title="No offers yet"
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
  const otherFirst = other.split(" ")[0];
  const label = statusLabel(offer, me);
  const urgent = needsAction(offer, me);
  const open = isOpen(offer);
  const status = currentStatus(offer);
  const finished = !open && status !== "accepted";

  return (
    <TouchableOpacity
      accessibilityLabel={`${offer.listing?.name ?? "Listing"}, ${formatCents(offer.amount_cents)}, ${buying ? "from you to" : "from"} ${other}, ${label}${open ? `, ${timeLeftLabel(offer.expires_at)}` : ""}`}
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/offer", params: { id: offer.id } })}
      style={styles.row}
    >
      <ListingThumb dimmed={finished && status !== "completed"} uri={offer.listing?.imageUrl} />
      <View style={styles.rowMain}>
        <View style={styles.rowTop}>
          <Text numberOfLines={1} style={styles.rowTitle}>{offer.listing?.name ?? "Listing removed"}</Text>
          <Text style={[styles.rowPrice, finished && styles.muted]}>{formatCents(offer.amount_cents)}</Text>
        </View>
        <Text numberOfLines={1} style={styles.rowSub}>
          {buying ? `To ${otherFirst}` : `From ${otherFirst}`}
          {open ? ` · ${timeLeftLabel(offer.expires_at)}` : ""}
        </Text>
        {status === "accepted" ? (
          <View style={styles.progressRow}>
            <DealProgress offer={offer} />
            <Text style={[styles.status, urgent && styles.statusUrgent]}>{urgent ? "Your step" : "Their step"}</Text>
          </View>
        ) : (
          <View style={styles.statusRow}>
            {status === "completed" ? <Ionicons color={colors.success} name="checkmark-circle" size={15} /> : null}
            {urgent ? <View style={styles.dot} /> : null}
            <Text style={[styles.status, urgent && styles.statusUrgent, status === "completed" && styles.statusDone]}>{label}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20, paddingBottom: 40 },
  signedOut: { flex: 1, justifyContent: "center", padding: 20, paddingBottom: 80 },
  section: { gap: 2 },
  sectionTitle: { ...typography.eyebrow, color: colors.textSecondary, marginBottom: 4 },
  row: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 14,
    paddingVertical: 12,
  },
  rowMain: { flex: 1, gap: 3 },
  rowTop: { alignItems: "baseline", flexDirection: "row", gap: 10 },
  rowTitle: { ...typography.bodyStrong, color: colors.text, flex: 1 },
  rowPrice: { ...typography.price, color: colors.text },
  muted: { color: colors.textSecondary },
  rowSub: { ...typography.caption, color: colors.textSecondary },
  statusRow: { alignItems: "center", flexDirection: "row", gap: 5, marginTop: 2 },
  progressRow: { alignItems: "center", flexDirection: "row", gap: 10, marginTop: 4 },
  dot: { backgroundColor: colors.accent, borderRadius: 4, height: 8, width: 8 },
  status: { ...typography.label, color: colors.textSecondary },
  statusUrgent: { color: colors.link },
  statusDone: { color: colors.success },
});
