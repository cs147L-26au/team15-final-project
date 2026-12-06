import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import Avatar from "../components/Avatar";
import DealProgress from "../components/DealProgress";
import { useGuestSignIn } from "../components/GuestPreviewBanner";
import { KeyboardDoneBar } from "../components/KeyboardDoneBar";
import ListingThumb from "../components/ListingThumb";
import ScreenHeader from "../components/ScreenHeader";
import { Button, ErrorMessage } from "../components/ui";
import { dealEmailUrl, dealSmsUrl, sellerCallUrl } from "../lib/contact-seller";
import { waitingNotes } from "../lib/deal-stages";
import { formatPriceInput, parsePriceCents } from "../lib/manage-listing";
import {
  acceptOffer,
  BUYER_STEPS,
  cancelOffer,
  counterOffer,
  currentStatus,
  declineOffer,
  describeEvent,
  EXTENSION_HOURS,
  extendOffer,
  formatCents,
  isStepDone,
  markStep,
  MAX_OFFER_MESSAGE,
  type Offer,
  type OfferEvent,
  type OfferStep,
  roleIn,
  SELLER_STEPS,
  STEP_LABELS,
  statusLabel,
  timeLeftLabel,
  whoseTurn,
  withdrawOffer,
} from "../lib/offers";
import {
  HANDLE_PROMPTS,
  isHandleMethod,
  orderByPreference,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  paymentLink,
} from "../lib/payment-methods";
import { PREVIEW_OFFER_EVENTS, PREVIEW_SELLERS, previewListing, previewSeller } from "../lib/preview-data";
import { supabase } from "../lib/supabase";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useOffers } from "../providers/OffersProvider";
import { type Colors, fontSize, radius, typography } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Person = {
  id: string;
  display_name: string;
  contact_email?: string | null;
  contact_phone?: string | null;
  payment_methods: string[];
  preferred_payment: string | null;
  venmo_username: string | null;
};

type Detail = {
  offer: Offer & { listing: { id: string; name: string; status: string; price_cents: number; pickup_location_id: string | null } | null };
  events: OfferEvent[];
  people: Record<string, Person>;
  /** The seller's payment handles; readable only by the buyer once the offer is accepted. */
  handles: Partial<Record<PaymentMethod, string>>;
  pickupName: string | null;
};

/** One offer: its price, whose turn it is, the actions you can take, and its history. Opened with `?id=`. */
export default function OfferScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { announce } = useAccessibility();
  const { promptSignIn } = useGuestSignIn();
  const { refresh: refreshInbox, offers: inbox, viewerId, isFixture } = useOffers();
  const me = viewerId;
  // The inbox already has a signed photo for this listing.
  const photo = inbox.find((o) => o.id === id)?.listing?.imageUrl ?? null;
  const [detail, setDetail] = useState<Detail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCountering, setIsCountering] = useState(false);
  const [counterPrice, setCounterPrice] = useState("");
  const [counterNote, setCounterNote] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    // Fixture builds: a sample offer from the inbox, with sample history and people.
    if (isFixture) {
      const sample = inbox.find((o) => o.id === id);
      if (sample) {
        const seller = previewSeller(sample.seller_id);
        const person = (pid: string): Person => {
          const p = PREVIEW_SELLERS.find((x) => x.id === pid);
          return {
            id: pid,
            display_name: p?.name ?? "Someone",
            payment_methods: p?.paymentMethods ?? [],
            preferred_payment: p?.paymentMethods[0] ?? null,
            venmo_username: p?.venmoUsername ?? null,
            // Sample contact details (fictional 555 number) so the contact row can be reviewed.
            contact_phone: "+16505550123",
            contact_email: `${pid.replace("preview-", "")}@example.com`,
          };
        };
        setDetail({
          offer: { ...sample, listing: sample.listing ? { ...sample.listing, pickup_location_id: null } : null },
          events: PREVIEW_OFFER_EVENTS[sample.id] ?? [],
          people: { [sample.buyer_id]: person(sample.buyer_id), [sample.seller_id]: person(sample.seller_id) },
          handles: seller?.venmoUsername ? { venmo: seller.venmoUsername } : {},
          pickupName: previewSeller(previewListing(sample.listing_id)?.sellerId ?? "")?.pickup.label ?? null,
        });
      }
      setIsLoading(false);
      return;
    }
    const { data: offer, error: offerError } = await supabase
      .from("offers")
      .select("*, listing:listings(id, name, status, price_cents, pickup_location_id)")
      .eq("id", id)
      .maybeSingle();
    if (offerError || !offer) {
      setDetail(null);
      setError(offerError ? "Could not load this offer. Pull down to try again." : null);
      setIsLoading(false);
      return;
    }
    const o = offer as unknown as Detail["offer"];
    const [eventsRes, peopleRes, handlesRes, pickupRes] = await Promise.all([
      supabase.from("offer_events").select("*").eq("offer_id", o.id).order("created_at"),
      supabase.from("profiles").select("*").in("id", [o.buyer_id, o.seller_id]),
      o.buyer_id === me && (o.status === "accepted" || o.status === "completed")
        ? supabase.from("payment_handles").select("method, handle").eq("user_id", o.seller_id)
        : Promise.resolve({ data: [] as { method: string; handle: string }[] }),
      o.listing?.pickup_location_id
        ? supabase.from("pickup_locations").select("label").eq("id", o.listing.pickup_location_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    const people = Object.fromEntries(
      ((peopleRes.data ?? []) as unknown as Person[]).map((p) => [
        p.id,
        { ...p, payment_methods: p.payment_methods ?? [], preferred_payment: p.preferred_payment ?? null },
      ]),
    );
    const handles: Detail["handles"] = {};
    (handlesRes.data ?? []).forEach((h) => {
      handles[h.method as PaymentMethod] = h.handle;
    });
    // Older Venmo usernames live on the public profile too.
    const seller = people[o.seller_id];
    if (!handles.venmo && seller?.venmo_username) handles.venmo = seller.venmo_username;

    setDetail({ offer: o, events: eventsRes.data ?? [], people, handles, pickupName: pickupRes.data?.label ?? null });
    setError(null);
    setIsLoading(false);
  }, [id, me, isFixture, inbox]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  /** Run one action, then reload this offer and the inbox badge. */
  async function act(name: string, run: () => Promise<unknown>, spoken: string) {
    if (isFixture) {
      promptSignIn("respond to offers");
      return;
    }
    setBusy(name);
    setError(null);
    try {
      await run();
      announce(spoken);
      setIsCountering(false);
      await Promise.all([load(), refreshInbox()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't go through. Try again.");
      await load();
    } finally {
      setBusy(null);
    }
  }

  function confirm(title: string, message: string, actionLabel: string, onConfirm: () => void, destructive = false) {
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: actionLabel, style: destructive ? "destructive" : "default", onPress: onConfirm },
    ]);
  }

  if (!me) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safe}>
        <ScreenHeader backTo="/(tabs)" inset title="Offer" />
        <Text style={[styles.body, styles.pad]}>Sign in to see this offer.</Text>
      </SafeAreaView>
    );
  }

  if (isLoading || !detail) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safe}>
        <ScreenHeader backTo="/offers" inset title="Offer" />
        {isLoading ? (
          <ActivityIndicator color={colors.text} style={styles.loader} />
        ) : (
          <View style={[styles.pad, styles.gap]}>
            {error ? <ErrorMessage message={error} /> : <Text style={styles.body}>This offer is no longer available.</Text>}
          </View>
        )}
      </SafeAreaView>
    );
  }

  const { offer, events, people, handles, pickupName } = detail;
  const role = roleIn(offer, me);
  const status = currentStatus(offer);
  const turn = whoseTurn(offer);
  const myTurn = turn !== null && turn === role;
  const buyer = people[offer.buyer_id];
  const seller = people[offer.seller_id];
  const other = role === "buyer" ? seller : buyer;
  const otherFirst = other?.display_name.split(" ")[0] ?? (role === "buyer" ? "The seller" : "The buyer");
  const names = Object.fromEntries(Object.values(people).map((p) => [p.id, p.display_name]));
  const listingName = offer.listing?.name ?? "This listing";
  const price = formatCents(offer.amount_cents);
  const counterCents = parsePriceCents(counterPrice);

  function startCounter() {
    setCounterPrice(formatPriceInput(offer.amount_cents));
    setCounterNote("");
    setIsCountering(true);
  }

  const steps: OfferStep[] = role === "buyer" ? BUYER_STEPS : SELLER_STEPS;
  const theirSteps: OfferStep[] = role === "buyer" ? SELLER_STEPS : BUYER_STEPS;

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <ScreenHeader backTo="/offers" inset title={role === "buyer" ? "Your offer" : "Offer on your listing"} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl onRefresh={() => void load()} refreshing={false} tintColor={colors.text} />}
        >
          {/* Summary */}
          <TouchableOpacity
            accessibilityHint="Opens the listing"
            accessibilityRole="button"
            disabled={!offer.listing}
            onPress={() => offer.listing && router.push({ pathname: "/item-detail", params: { id: offer.listing.id } })}
            style={styles.summary}
          >
            <ListingThumb size={64} uri={photo} />
            <View style={styles.flex}>
              <Text numberOfLines={2} style={styles.listingName}>{listingName}</Text>
              <Text style={styles.sub}>
                {role === "buyer" ? `Sold by ${seller?.display_name ?? "the seller"}` : `Offer from ${buyer?.display_name ?? "a buyer"}`}
                {offer.listing ? ` · asking ${formatCents(offer.listing.price_cents)}` : ""}
              </Text>
            </View>
            <Ionicons color={colors.textMuted} name="chevron-forward" size={18} />
          </TouchableOpacity>

          <View style={styles.priceBlock}>
            <Text style={styles.bigPrice}>{price}</Text>
            <Text accessibilityLiveRegion="polite" style={[styles.status, myTurn && styles.statusUrgent]}>
              {statusLabel(offer, me)}
            </Text>
            {turn ? (
              <View style={styles.timeLeft}>
                <Ionicons color={colors.textSecondary} name="time-outline" size={15} />
                <Text style={styles.sub}>
                  {timeLeftLabel(offer.expires_at)}
                  {offer.extended ? ` · extended ${EXTENSION_HOURS} hours` : ""}
                </Text>
              </View>
            ) : null}
          </View>

          {error ? <ErrorMessage message={error} /> : null}

          {/* Open offer: answer it, or wait. */}
          {turn && myTurn && !isCountering ? (
            <View style={styles.gap}>
              <Button
                loading={busy === "accept"}
                onPress={() =>
                  confirm(
                    `Accept ${price}?`,
                    role === "seller"
                      ? `${listingName} goes on hold for ${otherFirst}, and other offers on it are declined.`
                      : `${otherFirst} will hold ${listingName} for you. You'll pay them directly.`,
                    "Accept",
                    () => void act("accept", () => acceptOffer(supabase, offer.id), "Offer accepted"),
                  )
                }
              >
                {`Accept ${price}`}
              </Button>
              <Button onPress={startCounter} variant="secondary">
                {role === "seller" ? "Counter" : "Send a new price"}
              </Button>
              {role === "seller" ? (
                <Button
                  loading={busy === "decline"}
                  onPress={() =>
                    confirm("Decline this offer?", `${otherFirst} will see that you declined.`, "Decline", () =>
                      void act("decline", () => declineOffer(supabase, offer.id), "Offer declined"), true)
                  }
                  variant="secondary"
                >
                  Decline
                </Button>
              ) : null}
            </View>
          ) : null}

          {turn && !myTurn ? (
            <Text style={styles.body}>
              {otherFirst} has until the deadline to accept, counter or decline. You'll see their answer here.
            </Text>
          ) : null}

          {isCountering ? (
            <View style={styles.card}>
              <Text style={styles.label}>{role === "seller" ? "Your counteroffer" : "Your new price"}</Text>
              <View style={styles.priceField}>
                <Text style={styles.dollar}>$</Text>
                <TextInput
                  accessibilityLabel="Price in dollars"
                  autoFocus
                  inputAccessoryViewID="counter-keyboard"
                  keyboardType="decimal-pad"
                  onChangeText={setCounterPrice}
                  style={styles.priceInput}
                  value={counterPrice}
                />
              </View>
              <TextInput
                accessibilityLabel={`Note to ${otherFirst}, optional`}
                inputAccessoryViewID="counter-keyboard"
                maxLength={MAX_OFFER_MESSAGE}
                multiline
                onChangeText={setCounterNote}
                placeholder={`Note to ${otherFirst} (optional)`}
                placeholderTextColor={colors.textMuted}
                style={styles.noteInput}
                value={counterNote}
              />
              <Button
                disabled={counterCents === null}
                loading={busy === "counter"}
                onPress={() =>
                  counterCents !== null &&
                  void act("counter", () => counterOffer(supabase, offer.id, counterCents, counterNote), "Counteroffer sent")
                }
              >
                {counterCents === null ? "Send" : `Send ${formatCents(counterCents)}`}
              </Button>
              <Button onPress={() => setIsCountering(false)} variant="secondary">
                Cancel
              </Button>
            </View>
          ) : null}

          {/* Housekeeping on open offers. */}
          {turn && role === "seller" && !offer.extended && !isCountering ? (
            <TouchableOpacity
              accessibilityHint={`Gives this offer ${EXTENSION_HOURS} more hours before it expires`}
              accessibilityRole="button"
              disabled={busy !== null}
              onPress={() => void act("extend", () => extendOffer(supabase, offer.id), "Offer extended")}
              style={styles.textBtn}
            >
              <Ionicons color={colors.link} name="time-outline" size={18} />
              <Text style={styles.textBtnLabel}>Extend {EXTENSION_HOURS} hours</Text>
            </TouchableOpacity>
          ) : null}
          {turn && role === "seller" && !myTurn ? (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={busy !== null}
              onPress={() =>
                confirm("Decline this offer?", `${otherFirst} will see that you declined.`, "Decline", () =>
                  void act("decline", () => declineOffer(supabase, offer.id), "Offer declined"), true)
              }
              style={styles.textBtn}
            >
              <Text style={styles.textBtnMuted}>Decline instead</Text>
            </TouchableOpacity>
          ) : null}
          {turn && role === "buyer" && !isCountering ? (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={busy !== null}
              onPress={() =>
                confirm("Withdraw your offer?", `${otherFirst} won't be able to accept it anymore.`, "Withdraw", () =>
                  void act("withdraw", () => withdrawOffer(supabase, offer.id), "Offer withdrawn"), true)
              }
              style={styles.textBtn}
            >
              <Text style={styles.textBtnMuted}>Withdraw offer</Text>
            </TouchableOpacity>
          ) : null}

          {/* Accepted: next steps. */}
          {status === "accepted" || status === "completed" ? (
            <View style={styles.card}>
              {status === "accepted" ? (
                <ContactRow
                  listingName={listingName}
                  onSample={isFixture ? () => promptSignIn("contact people") : undefined}
                  person={other}
                  role={role === "buyer" ? "seller" : "buyer"}
                />
              ) : null}
              <DealProgress offer={offer} variant="full" />
              {status === "accepted" && role
                ? waitingNotes(offer, role, otherFirst).map((note) => (
                    <View
                      accessibilityLiveRegion="polite"
                      accessible
                      key={note.stage}
                      style={[styles.waitNote, note.mine && styles.waitNoteMine]}
                    >
                      <Ionicons
                        color={note.mine ? colors.warning : colors.textSecondary}
                        name={note.mine ? "alert-circle" : "time-outline"}
                        size={18}
                      />
                      <Text style={[styles.waitText, note.mine && styles.waitTextMine]}>{note.text}</Text>
                    </View>
                  ))
                : null}
              <Text accessibilityRole="header" style={styles.cardTitle}>
                {status === "completed" ? "All done" : "Next steps"}
              </Text>
              <Text style={styles.body}>
                {status === "completed"
                  ? `${role === "buyer" ? "You bought" : "You sold"} ${listingName} for ${price}.`
                  : `Work out the meetup with ${otherFirst}. Selli never handles the money.`}
              </Text>
              {pickupName && status === "accepted" ? (
                <View style={styles.pickupRow}>
                  <View style={styles.pickupIcon}>
                    <Ionicons color={colors.text} name="location-outline" size={18} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.payTitle}>{pickupName}</Text>
                    <Text style={styles.sub}>Pickup spot</Text>
                  </View>
                </View>
              ) : null}

              {role === "buyer" && status === "accepted" ? (
                <PayOptions
                  amountCents={offer.amount_cents}
                  handles={handles}
                  listingName={listingName}
                  seller={seller}
                  sellerFirst={otherFirst}
                />
              ) : null}

              <Text style={styles.label}>Your checklist</Text>
              {steps.map((step) => {
                const done = isStepDone(offer, step);
                return (
                  <TouchableOpacity
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done, disabled: done || status !== "accepted" }}
                    disabled={done || status !== "accepted" || busy !== null}
                    key={step}
                    onPress={() =>
                      confirm(
                        `${STEP_LABELS[step]}?`,
                        `${otherFirst} will see this. You can't uncheck it.`,
                        "Yes",
                        () => void act(step, () => markStep(supabase, offer.id, step), `${STEP_LABELS[step]} checked off`),
                      )
                    }
                    style={styles.check}
                  >
                    {busy === step ? (
                      <ActivityIndicator color={colors.link} />
                    ) : (
                      <Ionicons color={done ? colors.success : colors.textMuted} name={done ? "checkbox" : "square-outline"} size={24} />
                    )}
                    <Text style={styles.checkLabel}>{STEP_LABELS[step]}</Text>
                  </TouchableOpacity>
                );
              })}
              <Text style={styles.label}>{otherFirst}'s checklist</Text>
              {theirSteps.map((step) => {
                const done = isStepDone(offer, step);
                return (
                  <View accessibilityLabel={`${STEP_LABELS[step]}, ${done ? "done" : "not yet"}`} accessible key={step} style={styles.check}>
                    <Ionicons color={done ? colors.success : colors.textMuted} name={done ? "checkmark-circle" : "ellipse-outline"} size={22} />
                    <Text style={[styles.checkLabel, !done && styles.muted]}>{STEP_LABELS[step]}</Text>
                  </View>
                );
              })}

              {status === "accepted" ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  disabled={busy !== null}
                  onPress={() =>
                    confirm(
                      "Call off this deal?",
                      `${listingName} goes back on sale and ${otherFirst} will see that you called it off.`,
                      "Call off",
                      () => void act("cancel", () => cancelOffer(supabase, offer.id), "Deal called off"),
                      true,
                    )
                  }
                  style={styles.textBtn}
                >
                  <Text style={styles.textBtnMuted}>Call off this deal</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          {/* Closed without a sale. */}
          {status === "declined" || status === "withdrawn" || status === "expired" || status === "cancelled" ? (
            <View style={styles.gap}>
              <Text style={styles.body}>
                {status === "expired"
                  ? "Nobody answered in time, so this offer expired."
                  : status === "declined"
                    ? "This offer was declined."
                    : status === "withdrawn"
                      ? "This offer was withdrawn."
                      : "This deal was called off."}
              </Text>
              {role === "buyer" && offer.listing?.status === "available" ? (
                <Button
                  onPress={() => router.push({ pathname: "/item-detail", params: { id: offer.listing!.id } })}
                  variant="secondary"
                >
                  Make a new offer
                </Button>
              ) : null}
            </View>
          ) : null}

          {/* History */}
          <View style={styles.gap}>
            <Text accessibilityRole="header" style={styles.label}>History</Text>
            {events.map((event, i) => (
              <View key={event.id} style={styles.event}>
                <View style={styles.rail}>
                  <View style={[styles.dot, i === events.length - 1 && styles.dotLatest]} />
                  {i < events.length - 1 ? <View style={styles.railLine} /> : null}
                </View>
                <View style={styles.flex}>
                  <Text style={styles.eventText}>{describeEvent(event, me, names)}</Text>
                  {event.message ? <Text style={styles.eventNote}>“{event.message}”</Text> : null}
                  <Text style={styles.eventTime}>
                    {new Date(event.created_at).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
        <KeyboardDoneBar nativeID="counter-keyboard" placement="inline" />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** How to pay the seller, preferred method first. Links open the app with the amount filled in where possible. */
function PayOptions({
  seller,
  sellerFirst,
  handles,
  amountCents,
  listingName,
}: {
  seller: Person | undefined;
  sellerFirst: string;
  handles: Partial<Record<PaymentMethod, string>>;
  amountCents: number;
  listingName: string;
}) {
  const styles = useThemedStyles(makeStyles);
  const methods = orderByPreference(seller?.payment_methods, seller?.preferred_payment);
  const amount = formatCents(amountCents);

  async function open(url: string, fallbackUrl?: string) {
    try {
      await Linking.openURL(url);
    } catch {
      if (fallbackUrl) {
        try {
          await Linking.openURL(fallbackUrl);
          return;
        } catch {
          // fall through
        }
      }
      Alert.alert("Couldn't open that app", "Check that it's installed, or pay another way.");
    }
  }

  if (methods.length === 0) {
    return <Text style={styles.body}>{sellerFirst} hasn't listed payment methods. Ask how they'd like to be paid.</Text>;
  }

  return (
    <View style={styles.gap}>
      <Text style={styles.label}>Pay {sellerFirst} {amount}</Text>
      {methods.map((method) => {
        const preferred = method === seller?.preferred_payment;
        const handle = isHandleMethod(method) ? handles[method] : undefined;
        const link = paymentLink(method, handle, amountCents, `Selli: ${listingName}`);
        const title = `${PAYMENT_METHOD_LABELS[method]}${preferred ? " · preferred" : ""}`;
        return (
          <View key={method} style={[styles.payRow, preferred && styles.payRowPreferred]}>
            <Text style={styles.payTitle}>{title}</Text>
            {method === "cash" ? (
              <Text style={styles.body}>Bring {amount} in cash to the pickup.</Text>
            ) : link ? (
              <Button onPress={() => void open(link.url, link.fallbackUrl)} variant={preferred ? "primary" : "secondary"}>
                {`Pay ${amount} with ${PAYMENT_METHOD_LABELS[method]}`}
              </Button>
            ) : handle ? (
              <Text style={styles.body}>
                Send {amount} in your {method === "zelle" ? "bank app" : "Wallet or Messages app"} to{" "}
                <Text selectable style={styles.handle}>{handle}</Text>. Press and hold to copy.
              </Text>
            ) : (
              <Text style={styles.body}>
                Ask {sellerFirst} for their {isHandleMethod(method) ? HANDLE_PROMPTS[method].label.toLowerCase() : "details"}.
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

/**
 * The first thing after a deal is made: who's on the other side and how to reach
 * them. Only the ways they've shared appear; Selli has no in-app messaging yet.
 */
function ContactRow({
  person,
  role,
  listingName,
  onSample,
}: {
  person: Person | undefined;
  role: "buyer" | "seller";
  listingName: string;
  /** Sample deals ask the guest to sign in instead of opening an app. */
  onSample?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const name = person?.display_name ?? (role === "seller" ? "The seller" : "The buyer");
  const first = name.split(" ")[0];
  const phone = person?.contact_phone?.trim() || null;
  const email = person?.contact_email?.trim() || null;
  const platform = Platform.OS === "android" ? "android" : "ios";

  async function open(url: string) {
    if (onSample) return onSample();
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Couldn't open that", "Try again from your phone's own app.");
    }
  }

  const actions: { key: string; icon: keyof typeof Ionicons.glyphMap; label: string; url: string }[] = [];
  if (phone) {
    actions.push({ key: "text", icon: "chatbubble-outline", label: "Text", url: dealSmsUrl(phone, listingName, name, platform) });
    actions.push({ key: "call", icon: "call-outline", label: "Call", url: sellerCallUrl(phone) });
  }
  if (email) actions.push({ key: "email", icon: "mail-outline", label: "Email", url: dealEmailUrl(email, listingName, name) });

  return (
    <View style={styles.contact}>
      <View style={styles.contactTop}>
        <Avatar name={name} size={44} />
        <View style={styles.flex}>
          <Text style={styles.payTitle}>Contact {first}</Text>
          <Text style={styles.sub}>
            {actions.length > 0
              ? `Plan the pickup with the ${role}.`
              : `${first} hasn't shared a phone or email. Check their profile, or agree on a time at the pickup spot.`}
          </Text>
        </View>
      </View>
      {actions.length > 0 ? (
        <View style={styles.contactActions}>
          {actions.map((a) => (
            <TouchableOpacity
              accessibilityHint={`Opens your ${a.key === "email" ? "mail" : a.key === "call" ? "phone" : "messages"} app`}
              accessibilityLabel={`${a.label} ${first}`}
              accessibilityRole="button"
              key={a.key}
              onPress={() => void open(a.url)}
              style={styles.contactAction}
            >
              <Ionicons color={colors.text} name={a.icon} size={18} />
              <Text style={styles.contactActionText}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pad: { padding: 20 },
  gap: { gap: 10 },
  loader: { marginTop: 40 },
  content: { padding: 20, gap: 16, paddingBottom: 48 },
  summary: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 14,
    paddingBottom: 16,
  },
  listingName: { ...typography.bodyStrong, color: colors.text, fontSize: 16 },
  sub: { ...typography.caption, color: colors.textSecondary },
  priceBlock: { alignItems: "center", gap: 4, paddingVertical: 8 },
  bigPrice: { ...typography.display, color: colors.text },
  timeLeft: { alignItems: "center", flexDirection: "row", gap: 4 },
  status: { color: colors.textSecondary, fontSize: 15, fontWeight: "600" },
  statusUrgent: { color: colors.link },
  body: { color: colors.textSecondary, fontSize: 15, lineHeight: 21 },
  card: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, gap: 12, paddingTop: 20 },
  cardTitle: { ...typography.heading, color: colors.text, marginTop: 8 },
  label: { ...typography.eyebrow, color: colors.textSecondary, marginTop: 10 },
  pickupRow: { alignItems: "center", flexDirection: "row", gap: 12 },
  contact: { gap: 12, paddingBottom: 8 },
  // Waiting on someone: amber when it's you, quiet when it's the other person.
  waitNote: { alignItems: "flex-start", backgroundColor: colors.surfaceMuted, borderRadius: radius.md, flexDirection: "row", gap: 10, padding: 12 },
  waitNoteMine: { backgroundColor: colors.warningSurface },
  waitText: { color: colors.textSecondary, flex: 1, fontSize: 14, lineHeight: 20 },
  waitTextMine: { color: colors.warning, fontWeight: "600" },
  contactTop: { alignItems: "center", flexDirection: "row", gap: 12 },
  contactActions: { flexDirection: "row", gap: 8 },
  contactAction: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    justifyContent: "center",
    minHeight: 44,
  },
  contactActionText: { color: colors.text, fontSize: 15, fontWeight: "600" },
  pickupIcon: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  priceField: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 56,
    paddingHorizontal: 14,
  },
  dollar: { color: colors.text, fontSize: 24, fontWeight: "600", marginRight: 4 },
  priceInput: { color: colors.text, flex: 1, fontSize: 24, fontWeight: "600", paddingVertical: 8 },
  noteInput: {
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    minHeight: 72,
    paddingHorizontal: 12,
    paddingTop: 10,
    textAlignVertical: "top",
  },
  textBtn: { alignItems: "center", alignSelf: "center", flexDirection: "row", gap: 6, minHeight: 44 },
  textBtnLabel: { color: colors.link, fontSize: 15, fontWeight: "600" },
  textBtnMuted: { color: colors.textSecondary, fontSize: 15, textDecorationLine: "underline" },
  check: { alignItems: "center", flexDirection: "row", gap: 10, minHeight: 44 },
  checkLabel: { color: colors.text, fontSize: 15 },
  muted: { color: colors.textSecondary },
  payRow: { borderColor: colors.border, borderRadius: radius.md, borderWidth: 1, gap: 8, padding: 12 },
  payRowPreferred: { borderColor: colors.text, borderWidth: 1.5 },
  payTitle: { color: colors.text, fontSize: 15, fontWeight: "600" },
  handle: { color: colors.text, fontWeight: "700" },
  event: { flexDirection: "row", gap: 12 },
  rail: { alignItems: "center", width: 10 },
  railLine: { backgroundColor: colors.border, flex: 1, marginVertical: 2, width: 2 },
  dot: { backgroundColor: colors.borderStrong, borderRadius: 5, height: 10, marginTop: 5, width: 10 },
  dotLatest: { backgroundColor: colors.text },
  eventText: { color: colors.text, fontSize: 14, fontWeight: "500" },
  eventNote: { color: colors.textSecondary, fontSize: 14, fontStyle: "italic", lineHeight: 20 },
  eventTime: { color: colors.textMuted, fontSize: 12, marginBottom: 12 },
});
