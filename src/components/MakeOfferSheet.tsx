import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "./Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import { formatPriceInput, parsePriceCents } from "../lib/manage-listing";
import { formatCents, makeOffer, MAX_OFFER_MESSAGE, OFFER_HOURS, type Offer } from "../lib/offers";
import { supabase } from "../lib/supabase";
import { useAccessibility, useSheetAnimation } from "../providers/AccessibilityProvider";
import { useOffers } from "../providers/OffersProvider";
import { type Colors } from "../theme";
import { KeyboardDoneBar } from "./KeyboardDoneBar";
import { Button, ErrorMessage } from "./ui";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Props = {
  visible: boolean;
  listing: { id: string; name: string; price_cents: number };
  sellerFirstName: string;
  onClose: () => void;
};

/** Confirm an offer: the price (asking price to start) and an optional note to the seller. */
export default function MakeOfferSheet({ visible, listing, sellerFirstName, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const sheetAnimation = useSheetAnimation();
  const { announce } = useAccessibility();
  const { refresh } = useOffers();
  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState<Offer | null>(null);

  useEffect(() => {
    if (!visible) return;
    setPrice(formatPriceInput(listing.price_cents));
    setNote("");
    setError(null);
    setSent(null);
  }, [visible, listing.price_cents]);

  const cents = parsePriceCents(price);
  const priceError =
    price.trim() && !price.trim().endsWith(".") && cents === null ? "Enter a price like 12 or 12.50." : null;
  const belowAsking = cents !== null && cents < listing.price_cents;

  async function send() {
    if (cents === null) {
      setError("Enter a price like 12 or 12.50, or leave it blank to offer it for free.");
      return;
    }
    setIsSending(true);
    setError(null);
    try {
      const offer = await makeOffer(supabase, listing.id, cents, note);
      setSent(offer);
      announce(`Offer of ${formatCents(cents)} sent`);
      void refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send your offer. Try again.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Modal animationType={sheetAnimation} onRequestClose={onClose} transparent visible={visible}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <SafeAreaView accessibilityViewIsModal edges={["bottom"]} style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>{sent ? "Offer sent" : "Make an offer"}</Text>
            <TouchableOpacity accessibilityLabel="Close" accessibilityRole="button" onPress={onClose} style={styles.close}>
              <Ionicons color={colors.text} name="close" size={24} />
            </TouchableOpacity>
          </View>

          {sent ? (
            <View style={styles.body}>
              <Text style={styles.text}>
                {sellerFirstName} will see your {formatCents(sent.amount_cents)} offer on {listing.name} in Selli. They
                have {OFFER_HOURS} hours to accept, counter or decline.
              </Text>
              <Button
                onPress={() => {
                  onClose();
                  router.push({ pathname: "/offer", params: { id: sent.id } });
                }}
              >
                View your offer
              </Button>
              <Button onPress={onClose} variant="secondary">
                Done
              </Button>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
              <View style={styles.itemRow}>
                <Text numberOfLines={2} style={styles.itemName}>{listing.name}</Text>
                <Text style={styles.asking}>Asking {formatCents(listing.price_cents)}</Text>
              </View>

              <Text style={styles.label}>Your offer</Text>
              <View style={[styles.priceField, priceError ? styles.invalid : null]}>
                <Text style={styles.dollar}>$</Text>
                <TextInput
                  accessibilityHint="Starts at the asking price. Change it to offer a different price."
                  accessibilityLabel="Your offer in dollars"
                  inputAccessoryViewID="offer-keyboard"
                  keyboardType="decimal-pad"
                  onChangeText={setPrice}
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  style={styles.priceInput}
                  value={price.replace(/^\$/, "")}
                />
              </View>
              {priceError ? <Text style={styles.fieldError}>{priceError}</Text> : null}
              {belowAsking && !priceError ? (
                <Text style={styles.hint}>
                  {formatCents(listing.price_cents - (cents ?? 0))} under asking. {sellerFirstName} can accept, counter or
                  decline.
                </Text>
              ) : null}

              <Text style={styles.label}>
                Note to {sellerFirstName} <Text style={styles.optional}>optional</Text>
              </Text>
              <TextInput
                accessibilityLabel={`Note to ${sellerFirstName}, optional`}
                inputAccessoryViewID="offer-keyboard"
                maxLength={MAX_OFFER_MESSAGE}
                multiline
                onChangeText={setNote}
                placeholder="When you could pick it up, questions about the item…"
                placeholderTextColor={colors.textMuted}
                style={styles.noteInput}
                value={note}
              />

              <Text style={styles.small}>
                The seller will be notified in Selli. Offers expire after {OFFER_HOURS} hours. Selli never handles payment.
              </Text>
              {error ? <ErrorMessage message={error} /> : null}
              <Button disabled={cents === null} loading={isSending} onPress={() => void send()}>
                {cents === null ? "Send offer" : `Send ${formatCents(cents)} offer`}
              </Button>
            </ScrollView>
          )}
        </SafeAreaView>
      </KeyboardAvoidingView>
      <KeyboardDoneBar nativeID="offer-keyboard" />
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  backdrop: { backgroundColor: colors.backdrop, flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "90%",
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  handle: { alignSelf: "center", backgroundColor: colors.border, borderRadius: 3, height: 5, marginBottom: 8, width: 40 },
  header: { alignItems: "center", flexDirection: "row" },
  title: { color: colors.text, flex: 1, fontSize: 18, fontWeight: "700" },
  close: { alignItems: "center", justifyContent: "center", minHeight: 44, minWidth: 44 },
  body: { gap: 12, paddingBottom: 16 },
  text: { color: colors.textSecondary, fontSize: 15, lineHeight: 21 },
  itemRow: {
    alignItems: "flex-start",
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    flexDirection: "row",
    gap: 12,
    padding: 12,
  },
  itemName: { color: colors.text, flex: 1, fontSize: 15, fontWeight: "600" },
  asking: { color: colors.textSecondary, fontSize: 14 },
  label: { color: colors.text, fontSize: 13, fontWeight: "500" },
  optional: { color: colors.textSecondary, fontSize: 12, fontWeight: "400" },
  priceField: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 56,
    paddingHorizontal: 14,
  },
  invalid: { borderColor: colors.danger },
  dollar: { color: colors.text, fontSize: 24, fontWeight: "600", marginRight: 4 },
  priceInput: { color: colors.text, flex: 1, fontSize: 24, fontWeight: "600", paddingVertical: 8 },
  fieldError: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  hint: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  noteInput: {
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    minHeight: 80,
    paddingHorizontal: 12,
    paddingTop: 10,
    textAlignVertical: "top",
  },
  small: { color: colors.textSecondary, fontSize: 12, lineHeight: 17 },
});
