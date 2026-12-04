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
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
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
  type PaymentMethod,
  paymentChanges,
  toPaymentMethods,
  validateVenmoUsername,
} from "../lib/payment-methods";
import { DISPLAY_NAME_MAX_LENGTH, hasItemsForSale, validateDisplayName } from "../lib/profile";
import { useAuth } from "../providers/AuthProvider";
import { useProfile } from "../providers/ProfileProvider";
import { KeyboardDoneBar } from "../components/KeyboardDoneBar";
import { colors } from "../theme";

function messageFrom(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function EditProfileScreen() {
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
    setContactEmail(profile.contact_email ?? "");
    setContactPhone(profile.contact_phone ? formatContactPhone(profile.contact_phone) : "");
  }, [profile]);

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
    setPaymentMethods((current) =>
      current.includes(method) ? current.filter((m) => m !== method) : toPaymentMethods([...current, method]),
    );
  }

  const acceptsVenmo = paymentMethods.includes("venmo");

  async function save() {
    setError(null);
    const validationError =
      validateDisplayName(displayName) ??
      validateContactEmail(contactEmail) ??
      validateContactPhone(contactPhone) ??
      (acceptsVenmo ? validateVenmoUsername(venmoUsername) : null);
    if (validationError) {
      setError(validationError);
      return;
    }

    const email = normalizeContactEmail(contactEmail) || null;
    const phone = normalizeContactPhone(contactPhone) || null;
    const payment = paymentChanges(paymentMethods, venmoUsername);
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
      });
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
              Selli doesn't handle payments. Sharing this helps buyers come ready to pay at pickup.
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
                      color={selected ? colors.background : colors.ink}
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
            {acceptsVenmo ? (
              <View style={styles.venmoField}>
                <Text style={styles.label}>Venmo username</Text>
                <View style={styles.prefixedInput}>
                  <Text style={styles.prefix}>@</Text>
                  <TextInput
                    inputAccessoryViewID="edit-profile-keyboard"
                    accessibilityLabel="Venmo username"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isBusy}
                    maxLength={31}
                    onChangeText={setVenmoUsername}
                    placeholder="your-username"
                    placeholderTextColor={colors.textMuted}
                    style={styles.prefixedTextInput}
                    value={venmoUsername.replace(/^@+/, "")}
                  />
                </View>
                <Text style={styles.hint}>Optional. Buyers can look you up before pickup.</Text>
              </View>
            ) : null}
            {paymentMethods.includes("zelle") ? (
              <Text style={styles.hint}>
                Share your Zelle phone or email in person. Your profile is visible to other users.
              </Text>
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
      </KeyboardAvoidingView>
      <KeyboardDoneBar nativeID="edit-profile-keyboard" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
    backgroundColor: "rgba(0,0,0,0.35)",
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
  venmoField: { gap: 6, marginTop: 8 },
  prefixedInput: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 44,
    paddingHorizontal: 12,
  },
  prefix: { color: colors.textMuted, fontSize: 15, marginRight: 2 },
  prefixedTextInput: { color: colors.text, flex: 1, fontSize: 15, minHeight: 44 },
});
