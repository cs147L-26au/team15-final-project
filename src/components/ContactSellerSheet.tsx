import { Ionicons } from "@expo/vector-icons";
import {
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "./Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  formatContactPhone,
  mapsSearchUrl,
  sellerCallUrl,
  sellerEmailUrl,
  sellerSmsUrl,
  venmoProfileUrl,
} from "../lib/contact-seller";
import { formatPaymentSummary } from "../lib/payment-methods";
import { useSheetAnimation } from "../providers/AccessibilityProvider";
import Avatar from "./Avatar";
import { type Colors, radius, typography } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

export type SellerContact = {
  name: string;
  avatarUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  paymentMethods: string[];
  venmoUsername: string | null;
};

export type PickupSpot = {
  name: string;
  address: string;
  instructions: string;
  latitude: number | null;
  longitude: number | null;
};

type Props = {
  visible: boolean;
  listingName: string;
  seller: SellerContact;
  pickup: PickupSpot | null;
  onClose: () => void;
};

async function open(url: string, failure: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Couldn't open that", failure);
  }
}

/** Everything a buyer needs to reach the seller, pay, and meet up safely. */
export default function ContactSellerSheet({ visible, listingName, seller, pickup, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const payment = formatPaymentSummary(seller.paymentMethods, seller.venmoUsername);
  const firstName = seller.name.split(" ")[0] || "The seller";
  const sheetAnimation = useSheetAnimation();

  return (
    <Modal animationType={sheetAnimation} onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <SafeAreaView accessibilityViewIsModal edges={["bottom"]} style={styles.sheet}>
          <View style={styles.handle} />
          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.header}>
              <Avatar name={seller.name} size={48} uri={seller.avatarUrl} />
              <View style={styles.headerText}>
                <Text accessibilityRole="header" style={styles.title}>Contact {firstName}</Text>
                <Text numberOfLines={1} style={styles.subtitle}>About “{listingName}”</Text>
              </View>
              <TouchableOpacity accessibilityLabel="Close" accessibilityRole="button" hitSlop={8} onPress={onClose}>
                <Ionicons color={colors.text} name="close" size={24} />
              </TouchableOpacity>
            </View>

            {seller.contactEmail ? (
              <TouchableOpacity
                accessibilityHint="Opens your email app with a message ready to send"
                accessibilityRole="button"
                onPress={() =>
                  void open(
                    sellerEmailUrl(seller.contactEmail!, listingName, seller.name),
                    "No email app is set up on this phone.",
                  )
                }
                style={styles.primaryBtn}
              >
                <Ionicons color={colors.onPrimary} name="mail-outline" size={18} />
                <Text style={styles.primaryText}>Email {firstName}</Text>
              </TouchableOpacity>
            ) : null}

            {seller.contactPhone ? (
              <View style={styles.phoneRow}>
                <TouchableOpacity
                  accessibilityHint="Opens your texting app with a message ready to send"
                  accessibilityLabel={`Text ${firstName}`}
                  accessibilityRole="button"
                  onPress={() =>
                    void open(
                      sellerSmsUrl(seller.contactPhone!, listingName, seller.name, Platform.OS === "ios" ? "ios" : "android"),
                      "This phone can't send text messages.",
                    )
                  }
                  style={[seller.contactEmail ? styles.phoneBtn : styles.primaryBtn, styles.flex]}
                >
                  <Ionicons
                    color={seller.contactEmail ? colors.text : colors.onPrimary}
                    name="chatbubble-outline"
                    size={18}
                  />
                  <Text style={seller.contactEmail ? styles.phoneText : styles.primaryText}>Text</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityHint="Starts a phone call"
                  accessibilityLabel={`Call ${firstName}`}
                  accessibilityRole="button"
                  onPress={() => void open(sellerCallUrl(seller.contactPhone!), "This phone can't make calls.")}
                  style={[styles.phoneBtn, styles.flex]}
                >
                  <Ionicons color={colors.text} name="call-outline" size={18} />
                  <Text style={styles.phoneText}>Call</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {seller.contactPhone ? (
              <Text selectable style={styles.muted}>
                {firstName}'s number: {formatContactPhone(seller.contactPhone)}
              </Text>
            ) : null}

            {!seller.contactEmail && !seller.contactPhone ? (
              <View style={styles.notice}>
                <Ionicons color={colors.textSecondary} name="mail-unread-outline" size={18} />
                <Text style={styles.noticeText}>
                  {firstName} hasn't added an email or phone number yet, so there's no way to reach them right now. Save this item to keep an eye on it, and check back soon.
                </Text>
              </View>
            ) : null}

            {/* Payment and pickup as two rows; each opens the app it points to. */}
            <View style={styles.rows}>
              <View accessible style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Ionicons color={colors.text} name="wallet-outline" size={18} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.rowLabel}>Payment</Text>
                  <Text style={styles.rowText}>
                    {payment ? `Accepts ${payment}` : `${firstName} hasn't said how they accept payment. Ask when you reach out.`}
                  </Text>
                </View>
              </View>
              {seller.venmoUsername && seller.paymentMethods.includes("venmo") ? (
                <TouchableOpacity
                  accessibilityHint="Opens Venmo"
                  accessibilityRole="link"
                  onPress={() => void open(venmoProfileUrl(seller.venmoUsername!), "Venmo could not be opened.")}
                  style={styles.linkRow}
                >
                  <Text style={styles.linkText}>@{seller.venmoUsername} on Venmo</Text>
                  <Ionicons color={colors.link} name="arrow-forward" size={16} />
                </TouchableOpacity>
              ) : null}

              <View accessible style={[styles.infoRow, styles.infoRowDivided]}>
                <View style={styles.infoIcon}>
                  <Ionicons color={colors.text} name="location-outline" size={18} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.rowLabel}>Pickup</Text>
                  {pickup ? (
                    <>
                      <Text style={styles.rowText}>{pickup.name}</Text>
                      {pickup.address && pickup.address !== pickup.name ? <Text style={styles.muted}>{pickup.address}</Text> : null}
                      {pickup.instructions ? <Text style={styles.instructions}>“{pickup.instructions}”</Text> : null}
                    </>
                  ) : (
                    <Text style={styles.rowText}>Agree on a pickup spot when you reach out.</Text>
                  )}
                </View>
              </View>
              {pickup ? (
                <TouchableOpacity
                  accessibilityHint="Opens Maps"
                  accessibilityRole="link"
                  onPress={() => void open(mapsSearchUrl(pickup), "Maps could not be opened.")}
                  style={styles.linkRow}
                >
                  <Text style={styles.linkText}>Open in Maps</Text>
                  <Ionicons color={colors.link} name="arrow-forward" size={16} />
                </TouchableOpacity>
              ) : null}
            </View>

            <View accessibilityRole="summary" style={styles.safety}>
              <Ionicons color={colors.warning} name="shield-checkmark-outline" size={20} />
              <View style={styles.flex}>
                <Text style={styles.safetyTitle}>Stay safe</Text>
                <Text style={styles.safetyText}>
                  Meet in a public spot on campus, inspect the item, then pay. Never pay before you see it.
                </Text>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  backdrop: { backgroundColor: colors.backdrop, flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    maxHeight: "85%",
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  handle: { alignSelf: "center", backgroundColor: colors.border, borderRadius: 3, height: 5, marginBottom: 8, width: 40 },
  body: { gap: 10, paddingBottom: 16 },
  header: { alignItems: "center", flexDirection: "row", gap: 12, marginBottom: 6 },
  headerText: { flex: 1 },
  title: { ...typography.heading, color: colors.text },
  subtitle: { color: colors.textSecondary, fontSize: 13 },
  primaryBtn: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    flexDirection: "row",
    gap: 8,
    minHeight: 50,
    justifyContent: "center",
  },
  primaryText: { color: colors.onPrimary, fontSize: 16, fontWeight: "600" },
  phoneRow: { flexDirection: "row", gap: 10 },
  phoneBtn: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    minHeight: 50,
  },
  phoneText: { color: colors.text, fontSize: 16, fontWeight: "600" },
  notice: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    flexDirection: "row",
    gap: 10,
    padding: 12,
  },
  noticeText: { color: colors.textBody, flex: 1, fontSize: 13, lineHeight: 18 },
  rows: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 6, paddingTop: 6 },
  infoRow: { alignItems: "flex-start", flexDirection: "row", gap: 12, paddingVertical: 10 },
  infoRowDivided: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 4 },
  infoIcon: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  rowLabel: { ...typography.label, color: colors.textSecondary },
  rowText: { ...typography.body, color: colors.text, flexShrink: 1 },
  muted: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  instructions: { color: colors.textBody, fontSize: 13, fontStyle: "italic", lineHeight: 18, marginTop: 2 },
  flex: { flex: 1 },
  linkRow: { alignItems: "center", flexDirection: "row", gap: 4, marginLeft: 48, minHeight: 36 },
  linkText: { color: colors.link, fontSize: 14, fontWeight: "700" },
  safety: {
    backgroundColor: colors.warningSurface,
    borderRadius: 12,
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
    padding: 12,
  },
  safetyTitle: { color: colors.warning, fontSize: 14, fontWeight: "600" },
  safetyText: { color: colors.warning, fontSize: 13, lineHeight: 18 },
});
