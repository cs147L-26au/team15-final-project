import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Redirect } from "expo-router";
import { goBack } from "../lib/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import Avatar from "../components/Avatar";
import { Button, ErrorMessage } from "../components/ui";
import {
  formatContactPhone,
  normalizeContactEmail,
  normalizeContactPhone,
  validateContactEmail,
  validateContactPhone,
} from "../lib/contact-seller";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  HANDLE_PROMPTS,
  isHandleMethod,
  normalizeHandle,
  type PaymentMethod,
  paymentChanges,
  toPaymentMethods,
  validateHandle,
} from "../lib/payment-methods";
import { loadMyHandles, type PaymentHandles, saveMyHandles } from "../lib/payment-handles";
import { supabase } from "../lib/supabase";
import { DISPLAY_NAME_MAX_LENGTH, hasItemsForSale, validateDisplayName } from "../lib/profile";
import { useAuth } from "../providers/AuthProvider";
import { useProfile } from "../providers/ProfileProvider";
import { KeyboardDoneBar } from "../components/KeyboardDoneBar";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

function messageFrom(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function EditProfileScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  const { avatarUrl, profile, removeAvatar, saveProfileDetails, setAvatarFromFile } = useProfile();
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(() =>
    toPaymentMethods(profile?.payment_methods),
  );
  const [venmoUsername, setVenmoUsername] = useState(profile?.venmo_username ?? "");
  const [handles, setHandles] = useState<PaymentHandles>({});
  const [preferred, setPreferred] = useState<PaymentMethod | null>(
    (profile?.preferred_payment as PaymentMethod | null | undefined) ?? null,
  );
  const [contactEmail, setContactEmail] = useState(profile?.contact_email ?? "");
  const [contactPhone, setContactPhone] = useState(() =>
    profile?.contact_phone ? formatContactPhone(profile.contact_phone) : "",
  );
  const loadedPaymentFor = useRef(profile ? profile.id : null);

  // The profile may still be loading when this screen opens.
  useEffect(() => {
    if (profile && !displayName) setDisplayName(profile.display_name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.display_name]);

  useEffect(() => {
    if (!profile || loadedPaymentFor.current === profile.id) return;
    loadedPaymentFor.current = profile.id;
    setPaymentMethods(toPaymentMethods(profile.payment_methods));
    setVenmoUsername(profile.venmo_username ?? "");
    setPreferred((profile.preferred_payment as PaymentMethod | null) ?? null);
    setContactEmail(profile.contact_email ?? "");
    setContactPhone(profile.contact_phone ? formatContactPhone(profile.contact_phone) : "");
  }, [profile]);

  // Handles are private, so they load separately from the public profile.
  useEffect(() => {
    if (!user) return;
    void loadMyHandles(supabase, user.id)
      .then((loaded) => setHandles((current) => ({ ...loaded, ...current })))
      .catch(() => {});
  }, [user]);

  if (!user) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }

  async function pickPhoto() {
    if (isSaving || isUpdatingPhoto) return;
    setError(null);
    setIsUpdatingPhoto(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        mediaTypes: ["images"],
        quality: 0.7,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      await setAvatarFromFile(asset.uri, asset.mimeType ?? "image/jpeg");
    } catch (uploadError) {
      setError(messageFrom(uploadError, "Unable to upload that photo."));
    } finally {
      setIsUpdatingPhoto(false);
    }
  }

  async function clearPhoto() {
    setError(null);
    setIsUpdatingPhoto(true);
    try {
      await removeAvatar();
    } catch (removeError) {
      setError(messageFrom(removeError, "Unable to remove your photo."));
    } finally {
      setIsUpdatingPhoto(false);
    }
  }

  function togglePaymentMethod(method: PaymentMethod) {
    setPaymentMethods((current) => {
      const next = current.includes(method) ? current.filter((m) => m !== method) : toPaymentMethods([...current, method]);
      // Keep a preference only while that method is still on; the first one you add becomes preferred.
      setPreferred((p) => (p && next.includes(p) ? p : next[0] ?? null));
      return next;
    });
  }

  // Venmo's handle lives with the others now; the old profile field still seeds it.
  const handleFor = (method: PaymentMethod) =>
    method === "venmo" ? handles.venmo ?? venmoUsername : isHandleMethod(method) ? handles[method] ?? "" : "";
  const setHandle = (method: PaymentMethod, value: string) => {
    if (!isHandleMethod(method)) return;
    setHandles((current) => ({ ...current, [method]: value }));
    if (method === "venmo") setVenmoUsername(value);
  };

  async function save() {
    setError(null);
    const validationError =
      validateDisplayName(displayName) ??
      validateContactEmail(contactEmail) ??
      validateContactPhone(contactPhone) ??
      paymentMethods.map((m) => (isHandleMethod(m) ? validateHandle(m, handleFor(m)) : null)).find(Boolean) ??
      null;
    if (validationError) {
      setError(validationError);
      return;
    }

    const email = normalizeContactEmail(contactEmail) || null;
    const phone = normalizeContactPhone(contactPhone) || null;
    const payment = paymentChanges(paymentMethods, handleFor("venmo"));
    const selectedHandles: PaymentHandles = {};
    paymentMethods.forEach((m) => {
      if (isHandleMethod(m) && handleFor(m).trim()) selectedHandles[m] = normalizeHandle(m, handleFor(m));
    });
    setIsSaving(true);
    try {
      // Buyers of items still for sale need some way to reach the seller.
      if (!email && !phone && (await hasItemsForSale(user!.id))) {
        setError("You have items for sale, so buyers need a way to reach you. Add an email or a phone number.");
        return;
      }
      await saveProfileDetails({
        displayName,
        contactEmail: email,
        // Only send the phone when it changed, so saving works before it's ever set.
        contactPhone: phone === (profile?.contact_phone ?? null) ? undefined : phone,
        paymentMethods: payment.payment_methods,
        venmoUsername: payment.venmo_username,
        preferredPayment: preferred && payment.payment_methods.includes(preferred) ? preferred : null,
      });
      await saveMyHandles(supabase, user!.id, selectedHandles);
      goBack("/(tabs)/profile");
    } catch (saveError) {
      setError(messageFrom(saveError, "Unable to save your profile."));
    } finally {
      setIsSaving(false);
    }
  }

  const isBusy = isSaving || isUpdatingPhoto;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View style={styles.navBar}>
            <TouchableOpacity accessibilityRole="button" onPress={() => goBack("/(tabs)/profile")} style={styles.navAction}>
              <Text style={styles.navCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text accessibilityRole="header" style={styles.navTitle}>Edit profile</Text>
            {/* Save sits at the bottom, where New listing keeps Post. */}
            <View style={styles.navAction} />
          </View>

          <View style={styles.photoSection}>
            <View>
              <Avatar name={displayName || profile?.display_name} size={112} uri={avatarUrl} />
              {isUpdatingPhoto ? (
                <View style={styles.photoOverlay}>
                  <ActivityIndicator color={colors.onPrimary} />
                </View>
              ) : null}
            </View>
            <View style={styles.photoActions}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={isBusy}
                onPress={() => void pickPhoto()}
              >
                <Text style={styles.photoLink}>{avatarUrl ? "Change photo" : "Add photo"}</Text>
              </TouchableOpacity>
              {profile?.avatar_path ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  disabled={isBusy}
                  onPress={() => void clearPhoto()}
                >
                  <Text style={[styles.photoLink, styles.removeLink]}>Remove</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Display name</Text>
              <Text style={styles.counter}>
                {displayName.length}/{DISPLAY_NAME_MAX_LENGTH}
              </Text>
            </View>
            <TextInput
              inputAccessoryViewID="edit-profile-keyboard"
              accessibilityLabel="Display name"
              autoCapitalize="words"
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              onChangeText={setDisplayName}
              placeholder="How buyers will see you"
              placeholderTextColor={colors.textMuted}
              returnKeyType="done"
              onSubmitEditing={() => void save()}
              style={styles.input}
              value={displayName}
            />
            <Text style={styles.hint}>Shown on your listings.</Text>
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text accessibilityRole="header" style={styles.label}>How buyers can reach you</Text>
              <Text style={styles.counter}>Email or phone</Text>
            </View>
            <Text style={styles.sublabel}>Email</Text>
            <TextInput
              inputAccessoryViewID="edit-profile-keyboard"
              accessibilityHint="Buyers see this on your listings so they can contact you"
              accessibilityLabel="Contact email for buyers"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              editable={!isBusy}
              keyboardType="email-address"
              maxLength={254}
              onChangeText={setContactEmail}
              placeholder="you@stanford.edu"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              value={contactEmail}
            />
            {!contactEmail && user.email ? (
              <TouchableOpacity
                accessibilityRole="button"
                disabled={isBusy}
                hitSlop={6}
                onPress={() => setContactEmail(user.email ?? "")}
              >
                <Text style={styles.useEmailLink}>Use {user.email}</Text>
              </TouchableOpacity>
            ) : null}
            <Text style={styles.sublabel}>Phone</Text>
            <TextInput
              inputAccessoryViewID="edit-profile-keyboard"
              accessibilityHint="Buyers can text or call this number about your listings"
              accessibilityLabel="Phone number for buyers"
              autoComplete="tel"
              editable={!isBusy}
              keyboardType="phone-pad"
              maxLength={24}
              onChangeText={setContactPhone}
              placeholder="(650) 555-0123"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              textContentType="telephoneNumber"
              value={contactPhone}
            />
            <Text style={styles.hint}>
              Signed-in buyers see these on your listings so they can arrange pickup. You need at least one to post.
            </Text>
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>How buyers can pay you</Text>
              <Text style={styles.counter}>Optional</Text>
            </View>
            <Text style={styles.hint}>
              Selli never handles money. When you accept an offer, the buyer gets a button to pay you in the app you prefer.
            </Text>
            <View style={styles.chips}>
              {PAYMENT_METHODS.map((method) => {
                const selected = paymentMethods.includes(method);
                return (
                  <TouchableOpacity
                    accessibilityLabel={PAYMENT_METHOD_LABELS[method]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected, disabled: isBusy }}
                    disabled={isBusy}
                    key={method}
                    onPress={() => togglePaymentMethod(method)}
                    style={[styles.chip, selected && styles.chipSelected]}
                  >
                    <Ionicons
                      color={selected ? colors.onPrimary : colors.ink}
                      name={selected ? "checkmark" : "add"}
                      size={16}
                    />
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {PAYMENT_METHOD_LABELS[method]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {paymentMethods.length > 0 ? (
              <View accessibilityLabel="Preferred payment method" accessibilityRole="radiogroup" style={styles.methodList}>
                {paymentMethods.map((method) => {
                  const isPreferred = preferred === method;
                  const handleError = isHandleMethod(method) ? validateHandle(method, handleFor(method)) : null;
                  return (
                    <View key={method} style={[styles.methodRow, isPreferred && styles.methodRowPreferred]}>
                      <View style={styles.methodHeader}>
                        <Text style={styles.methodName}>{PAYMENT_METHOD_LABELS[method]}</Text>
                        <TouchableOpacity
                          accessibilityLabel={`Prefer ${PAYMENT_METHOD_LABELS[method]}`}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: isPreferred }}
                          disabled={isBusy}
                          onPress={() => setPreferred(method)}
                          style={styles.preferBtn}
                        >
                          <Ionicons
                            color={isPreferred ? colors.link : colors.textMuted}
                            name={isPreferred ? "star" : "star-outline"}
                            size={18}
                          />
                          <Text style={[styles.preferText, isPreferred && styles.preferTextOn]}>
                            {isPreferred ? "Preferred" : "Make preferred"}
                          </Text>
                        </TouchableOpacity>
                      </View>
                      {isHandleMethod(method) ? (
                        <>
                          <TextInput
                            inputAccessoryViewID="edit-profile-keyboard"
                            accessibilityLabel={HANDLE_PROMPTS[method].label}
                            autoCapitalize="none"
                            autoCorrect={false}
                            editable={!isBusy}
                            keyboardType={method === "zelle" || method === "applepay" ? "email-address" : "default"}
                            maxLength={100}
                            onChangeText={(value) => setHandle(method, value)}
                            placeholder={`${HANDLE_PROMPTS[method].label}: ${HANDLE_PROMPTS[method].placeholder}`}
                            placeholderTextColor={colors.textMuted}
                            style={[styles.input, handleError ? styles.inputInvalid : null]}
                            value={handleFor(method)}
                          />
                          {handleError ? <Text style={styles.fieldError}>{handleError}</Text> : null}
                        </>
                      ) : (
                        <Text style={styles.hint}>Buyers bring cash to the pickup.</Text>
                      )}
                    </View>
                  );
                })}
                <Text style={styles.hint}>
                  Buyers see which methods you take. Usernames, emails and phone numbers are shown only to a buyer whose
                  offer you accept, so they can pay you.
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.readOnly}>{user.email}</Text>
            <Text style={styles.hint}>Only you can see your email.</Text>
          </View>
        </ScrollView>
        <SafeAreaView edges={["bottom"]} style={styles.footer}>
          {error ? <ErrorMessage message={error} /> : null}
          <Button disabled={isBusy || !profile} loading={isSaving} onPress={() => void save()}>
            Save
          </Button>
        </SafeAreaView>
        <KeyboardDoneBar nativeID="edit-profile-keyboard" placement="inline" />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: 20, gap: 20 },
  navBar: { alignItems: "center", flexDirection: "row", minHeight: 44, justifyContent: "space-between" },
  navCancel: { fontSize: 15, color: colors.text },
  navTitle: { flex: 1, textAlign: "center", fontSize: 17, fontWeight: "600", color: colors.text },
  navAction: { justifyContent: "center", minHeight: 44, minWidth: 64 },
  footer: {
    backgroundColor: colors.background,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  photoSection: { alignItems: "center", gap: 10 },
  photoOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    backgroundColor: colors.backdrop,
    borderRadius: 56,
    justifyContent: "center",
  },
  photoActions: { flexDirection: "row", gap: 20 },
  photoLink: { color: colors.text, fontSize: 14, textDecorationLine: "underline" },
  removeLink: { color: colors.danger },
  field: { gap: 6 },
  labelRow: { flexDirection: "row", justifyContent: "space-between" },
  label: { fontSize: 13, fontWeight: "500", color: colors.text },
  counter: { fontSize: 12, color: colors.textMuted },
  input: {
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  readOnly: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    color: colors.textSecondary,
    fontSize: 15,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  hint: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  sublabel: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  useEmailLink: { color: colors.text, fontSize: 13, textDecorationLine: "underline" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  chip: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 4,
    minHeight: 36,
    paddingHorizontal: 14,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontSize: 14, fontWeight: "500" },
  chipTextSelected: { color: colors.onPrimary },
  methodList: { gap: 10, marginTop: 10 },
  methodRow: { borderColor: colors.border, borderRadius: 12, borderWidth: 1, gap: 8, padding: 12 },
  methodRowPreferred: { backgroundColor: colors.accentSurface, borderColor: colors.primary },
  methodHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  methodName: { color: colors.text, fontSize: 15, fontWeight: "600" },
  preferBtn: { alignItems: "center", flexDirection: "row", gap: 4, minHeight: 44, paddingLeft: 8 },
  preferText: { color: colors.textSecondary, fontSize: 13 },
  preferTextOn: { color: colors.link, fontWeight: "600" },
  inputInvalid: { borderColor: colors.danger },
  fieldError: { color: colors.danger, fontSize: 13, lineHeight: 18 },
});
