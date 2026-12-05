import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Image, Modal, Pressable, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { type DealMoment, keysToMarkSeen, pendingMoments } from "../lib/deal-moments";
import { successFeedback } from "../lib/haptics";
import { formatCents, type OfferSummary } from "../lib/offers";
import { PREVIEW_SELLERS } from "../lib/preview-data";
import { fetchDisplayNames } from "../lib/profile-names";
import { supabase } from "../lib/supabase";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useOffers } from "../providers/OffersProvider";
import { expressive, radius, space, typography } from "../theme";
import { Text } from "./Typography";
import CategoryArt from "./illustrations/CategoryArt";

const seenKey = (viewer: string) => `@selli/deal-moments-seen/${viewer}`;

/**
 * The moment a deal is made or finished, for both people: a full-screen Selli
 * Expressive page with the item's photo, shown once per deal and stage. Mounted
 * once in app/_layout.tsx; it watches the offers inbox, so it appears right after
 * you accept or check off the last step, and the next time the other person opens
 * the app.
 */
export default function DealMomentHost() {
  const { offers, viewerId } = useOffers();
  const [seen, setSeen] = useState<Set<string> | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState<DealMoment | null>(null);

  // What this person has already seen, kept on the device.
  useEffect(() => {
    setSeen(null);
    setCurrent(null);
    if (!viewerId) return;
    AsyncStorage.getItem(seenKey(viewerId))
      .then((raw) => setSeen(new Set(raw ? (JSON.parse(raw) as string[]) : [])))
      .catch(() => setSeen(new Set()));
  }, [viewerId]);

  const queue = useMemo(() => (seen ? pendingMoments(offers, viewerId, seen) : []), [offers, viewerId, seen]);

  // Names of the other people in waiting moments.
  const otherIds = queue
    .map((m) => offers.find((o) => o.id === m.offerId))
    .map((o) => (o ? (o.buyer_id === viewerId ? o.seller_id : o.buyer_id) : ""))
    .filter(Boolean);
  useEffect(() => {
    if (otherIds.length === 0) return;
    const sample = Object.fromEntries(PREVIEW_SELLERS.map((p) => [p.id, p.name]));
    if (otherIds.every((id) => sample[id])) {
      setNames(sample);
      return;
    }
    void fetchDisplayNames(supabase, otherIds).then(setNames);
  }, [otherIds.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  // Show the next one. It counts as seen as soon as it appears, so it never repeats.
  useEffect(() => {
    if (current || !seen || !viewerId || queue.length === 0) return;
    const next = queue[0];
    const updated = new Set([...seen, ...keysToMarkSeen(next)]);
    setSeen(updated);
    void AsyncStorage.setItem(seenKey(viewerId), JSON.stringify([...updated])).catch(() => {});
    setCurrent(next);
  }, [queue, current, seen, viewerId]);

  const offer = current ? offers.find((o) => o.id === current.offerId) : undefined;
  if (!current || !offer) return null;

  const other = names[current.role === "buyer" ? offer.seller_id : offer.buyer_id]?.split(" ")[0];
  return <MomentPage moment={current} offer={offer} other={other} onClose={() => setCurrent(null)} />;
}

function copyFor(moment: DealMoment, offer: OfferSummary, other: string | undefined) {
  const item = offer.listing?.name ?? "the item";
  const price = formatCents(offer.amount_cents);
  const them = other ?? (moment.role === "buyer" ? "The seller" : "the buyer");
  if (moment.kind === "accepted") {
    return moment.role === "buyer"
      ? {
          ground: expressive.green,
          eyebrow: "Offer accepted",
          title: "It's yours.",
          body: `${them} accepted ${price} for ${item}. Work out the meetup, and pay when you pick it up.`,
          action: "See next steps",
        }
      : {
          ground: expressive.cardinal,
          eyebrow: "Offer accepted",
          title: "Sold.",
          body: `${item} is on hold for ${them} at ${price}. Work out the meetup, and check off each step as you go.`,
          action: "See next steps",
        };
  }
  return moment.role === "buyer"
    ? {
        ground: expressive.charcoal,
        eyebrow: "Purchase complete",
        title: "All yours.",
        body: `You bought ${item} from ${them} for ${price}.`,
        action: "View purchase",
      }
    : {
        ground: expressive.charcoal,
        eyebrow: "Sale complete",
        title: "Sold and done.",
        body: `${them} has ${item}, and you've been paid ${price}.`,
        action: "View sale",
      };
}

function MomentPage({
  moment,
  offer,
  other,
  onClose,
}: {
  moment: DealMoment;
  offer: OfferSummary;
  other: string | undefined;
  onClose: () => void;
}) {
  const { reduceMotion, announce } = useAccessibility();
  const copy = copyFor(moment, offer, other);
  const enter = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const photo = offer.listing?.imageUrl ?? null;

  useEffect(() => {
    successFeedback();
    announce(`${copy.eyebrow}. ${copy.title} ${copy.body}`);
    if (!reduceMotion) {
      Animated.spring(enter, { toValue: 1, useNativeDriver: true, friction: 7, tension: 60 }).start();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const open = () => {
    onClose();
    router.navigate({ pathname: "/offer", params: { id: offer.id } });
  };

  const cardMotion = {
    opacity: enter,
    transform: [
      { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) },
      { rotate: enter.interpolate({ inputRange: [0, 1], outputRange: ["-12deg", "-5deg"] }) },
    ],
  };

  return (
    <Modal animationType={reduceMotion ? "none" : "fade"} onRequestClose={onClose} statusBarTranslucent visible>
      <StatusBar style="light" />
      <SafeAreaView edges={["top", "bottom"]} style={[styles.page, { backgroundColor: copy.ground }]}>
        <View style={styles.top}>
          <TouchableOpacity accessibilityLabel="Close" accessibilityRole="button" hitSlop={8} onPress={onClose} style={styles.close}>
            <Ionicons color={expressive.onGround} name="close" size={24} />
          </TouchableOpacity>
        </View>

        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.art}>
          <Sparkles />
          <Animated.View style={[styles.card, cardMotion]}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photo} />
            ) : (
              <View style={[styles.photo, styles.photoEmpty]}>
                <CategoryArt art="tag" size={96} />
              </View>
            )}
            <View style={styles.cardFooter}>
              <Text numberOfLines={1} style={styles.cardName}>{offer.listing?.name ?? "Your item"}</Text>
              <Text style={[styles.cardPrice, { color: copy.ground }]}>{formatCents(offer.amount_cents)}</Text>
            </View>
          </Animated.View>
          <View style={[styles.stamp, { backgroundColor: expressive.onGround }]}>
            <Ionicons color={copy.ground} name="checkmark" size={30} />
          </View>
        </View>

        <View style={styles.copy}>
          <Text style={styles.eyebrow}>{copy.eyebrow}</Text>
          <Text accessibilityRole="header" style={styles.title}>{copy.title}</Text>
          <Text style={styles.body}>{copy.body}</Text>
        </View>

        <Pressable accessibilityRole="button" onPress={open} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
          <Text style={[styles.primaryText, { color: copy.ground }]}>{copy.action}</Text>
          <Ionicons color={copy.ground} name="arrow-forward" size={18} />
        </Pressable>
        <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.secondary}>
          <Text style={styles.secondaryText}>Not now</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </Modal>
  );
}

/** The same warm sparkles as the onboarding drawings. Decorative. */
function Sparkles() {
  return (
    <Svg height={300} pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 320 300" width="100%">
      <Circle cx={160} cy={150} fill="rgba(255,255,255,0.08)" r={128} />
      <Path d="M270 40 V74 M253 57 H287" stroke={expressive.glow} strokeLinecap="round" strokeWidth={6} />
      <Path d="M44 210 V236 M31 223 H57" stroke={expressive.glow} strokeLinecap="round" strokeWidth={5} />
      <Circle cx={60} cy={70} fill={expressive.glow} r={5} />
      <Circle cx={276} cy={246} fill={expressive.glow} r={4} />
    </Svg>
  );
}

// Expressive colors are the same in light and dark mode, so these styles don't need the theme.
const CARD = 216;
const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: space.xl },
  top: { alignItems: "flex-end", minHeight: 48 },
  close: { alignItems: "flex-end", justifyContent: "center", minHeight: 44, minWidth: 44 },
  art: { alignItems: "center", flex: 1, justifyContent: "center", minHeight: 300 },
  card: {
    backgroundColor: expressive.ivory,
    borderRadius: radius.lg,
    padding: 10,
    width: CARD,
  },
  photo: { backgroundColor: "#EDE6DA", borderRadius: radius.md, height: CARD - 20, width: CARD - 20 },
  photoEmpty: { alignItems: "center", justifyContent: "center" },
  cardFooter: { gap: 2, paddingHorizontal: 4, paddingTop: 10, paddingBottom: 4 },
  cardName: { ...typography.listingTitle, color: "#2A1A18" },
  cardPrice: { ...typography.priceLarge },
  stamp: {
    alignItems: "center",
    borderRadius: 30,
    height: 60,
    justifyContent: "center",
    marginLeft: CARD - 40,
    marginTop: -CARD - 40,
    position: "absolute",
    width: 60,
  },
  copy: { gap: 10, marginBottom: space.xl },
  eyebrow: { ...typography.eyebrow, color: expressive.glow },
  title: { ...typography.display, color: expressive.onGround },
  body: { ...typography.body, color: expressive.onGroundSoft, fontSize: 16, lineHeight: 23 },
  primary: {
    alignItems: "center",
    backgroundColor: expressive.onGround,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 54,
  },
  pressed: { opacity: 0.88 },
  primaryText: { fontSize: 17, fontWeight: "800", letterSpacing: -0.2 },
  secondary: { alignItems: "center", justifyContent: "center", marginBottom: space.xs, minHeight: 48 },
  secondaryText: { color: expressive.onGround, fontSize: 15, fontWeight: "600" },
});
