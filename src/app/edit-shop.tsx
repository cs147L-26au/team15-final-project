import { Redirect, router, useLocalSearchParams, usePreventRemove } from "expo-router";
import { goBack } from "../lib/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import PickupLocationPicker from "../components/PickupLocationPicker";
import ShopCover from "../components/ShopCover";
import ShopPhotoPicker from "../components/ShopPhotoPicker";
import { Button, ErrorMessage, FullScreenLoader } from "../components/ui";
import type { Shop } from "../lib/database.types";
import {
  deleteShop,
  pickupToSelection,
  SHOP_DESCRIPTION_MAX_LENGTH,
  SHOP_NAME_MAX_LENGTH,
  updateShop,
  validateShopFields,
} from "../lib/manage-shop";
import type { PickupSelection } from "../lib/maptiler";
import { readShopPhoto, removePreparedPhoto, type ShopPhoto } from "../lib/shop-photo";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/AuthProvider";

export default function EditShopScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const shopId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { isGuest, user } = useAuth();

  const [shop, setShop] = useState<Shop | null>(null);
  const [initialPickup, setInitialPickup] = useState<PickupSelection | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [pickup, setPickup] = useState<PickupSelection | null>(null);
  const [photo, setPhoto] = useState<ShopPhoto | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPreparingPhoto, setIsPreparingPhoto] = useState(false);
  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const [allowLeave, setAllowLeave] = useState(false);
  const photoRef = useRef<ShopPhoto | null>(null);
  const actionInFlight = useRef(false);

  const isBusy = isSaving || isDeleting || isPreparingPhoto;
  const hasChanges = Boolean(
    shop &&
      (name !== shop.name ||
        description !== shop.description ||
        pickup !== initialPickup ||
        photo ||
        removeCover),
  );

  const changePhoto = useCallback((next: ShopPhoto | null) => {
    removePreparedPhoto(photoRef.current);
    photoRef.current = next;
    setPhoto(next);
    if (next) setRemoveCover(false);
  }, []);

  useEffect(() => () => removePreparedPhoto(photoRef.current), []);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!shopId || !user) return;
      setIsLoading(true);
      setLoadError(null);
      const { data, error: queryError } = await supabase
        .from("shops")
        .select("*, pickup_locations(*)")
        .eq("id", shopId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!active) return;

      if (queryError) {
        setLoadError(queryError.message);
      } else if (!data) {
        setLoadError("This shop does not exist or you do not own it.");
      } else {
        const { pickup_locations: location, ...shopRow } = data;
        const selection = location ? pickupToSelection(location) : null;
        setShop(shopRow);
        setName(shopRow.name);
        setDescription(shopRow.description);
        setInitialPickup(selection);
        setPickup(selection);
      }
      setIsLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [shopId, user]);

  const disablePrevention = usePreventRemove(!allowLeave && (hasChanges || isBusy), ({ repeat }) => {
    if (isBusy) {
      Alert.alert("Please wait", isDeleting ? "Your shop is being deleted." : "Your changes are being saved.");
      return;
    }
    Alert.alert("Discard changes?", "Your edits to this shop will not be saved.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => { setAllowLeave(true); repeat(); } },
    ]);
  });

  if (!user) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }
  if (isLoading && !loadError) {
    return <FullScreenLoader label="Loading shop…" />;
  }
  if (!shop) {
    return (
      <SafeAreaView style={[styles.safe, styles.centerState]}>
        <ErrorMessage message={loadError ?? "This shop could not be found."} />
        <Button variant="secondary" onPress={() => goBack("/(tabs)/profile")}>Go back</Button>
      </SafeAreaView>
    );
  }

  function leave() {
    setAllowLeave(true);
    disablePrevention();
  }

  async function save() {
    if (!shop || actionInFlight.current || isPreparingPhoto) return;
    setError(null);
    const validationError = validateShopFields(name, description);
    if (validationError) {
      setError(validationError);
      return;
    }

    actionInFlight.current = true;
    setIsSaving(true);
    try {
      await updateShop(supabase, shop, {
        name,
        description,
        pickup,
        cover: photo ? await readShopPhoto(photo) : removeCover ? "remove" : undefined,
      });
      leave();
      goBack("/(tabs)/profile");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save your changes. Please try again.");
    } finally {
      setIsSaving(false);
      actionInFlight.current = false;
    }
  }

  async function performDelete() {
    if (!shop || actionInFlight.current) return;
    actionInFlight.current = true;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteShop(supabase, shop);
      leave();
      router.dismissTo("/(tabs)/profile");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not delete this shop. Please try again.");
    } finally {
      setIsDeleting(false);
      actionInFlight.current = false;
    }
  }

  function confirmDelete() {
    if (!shop || isBusy) return;
    Alert.alert(
      `Delete "${shop.name}"?`,
      "This permanently removes the shop, its cover photo, and its pickup location. Any listings in it stay listed on their own.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete shop", style: "destructive", onPress: () => void performDelete() },
      ],
    );
  }

  const showCurrentCover = Boolean(shop.cover_image_path && !removeCover);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}>
        <View style={styles.navBar}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: isBusy }}
            disabled={isBusy}
            onPress={() => goBack("/(tabs)/profile")}
            style={styles.cancelButton}
          >
            <Text style={styles.navCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text accessibilityRole="header" style={styles.navTitle}>Edit shop</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: isBusy || !hasChanges }}
            disabled={isBusy || !hasChanges}
            onPress={() => void save()}
            style={styles.saveButton}
          >
            {isSaving ? (
              <ActivityIndicator color="#111111" size="small" />
            ) : (
              <Text style={[styles.navSave, (isBusy || !hasChanges) && styles.disabledText]}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <ShopPhotoPicker
            value={photo}
            disabled={isBusy}
            onChange={changePhoto}
            onBusyChange={setIsPreparingPhoto}
            onError={setError}
            currentPreview={
              showCurrentCover && shop.cover_image_path ? (
                <ShopCover path={shop.cover_image_path} name={shop.name} style={StyleSheet.absoluteFill} />
              ) : undefined
            }
          />
          {showCurrentCover && !photo ? (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isBusy}
              onPress={() => setRemoveCover(true)}
              style={styles.linkButton}
            >
              <Text style={styles.removeText}>Remove current cover</Text>
            </TouchableOpacity>
          ) : null}
          {removeCover && !photo ? (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isBusy}
              onPress={() => setRemoveCover(false)}
              style={styles.linkButton}
            >
              <Text style={styles.hint}>Cover will be removed when you save · Undo</Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Shop name</Text>
            <TextInput
              accessibilityLabel="Shop name"
              autoCapitalize="words"
              editable={!isBusy}
              maxLength={SHOP_NAME_MAX_LENGTH}
              onChangeText={setName}
              placeholder="e.g. Moving-out sale"
              placeholderTextColor="#A8A8A8"
              style={styles.input}
              value={name}
            />
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Description</Text>
              <Text style={styles.counter}>{description.length}/{SHOP_DESCRIPTION_MAX_LENGTH}</Text>
            </View>
            <TextInput
              accessibilityLabel="Shop description"
              editable={!isBusy}
              maxLength={SHOP_DESCRIPTION_MAX_LENGTH}
              multiline
              numberOfLines={4}
              onChangeText={setDescription}
              placeholder="What you are selling and why"
              placeholderTextColor="#A8A8A8"
              style={styles.textarea}
              value={description}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Pickup location (optional)</Text>
            <TouchableOpacity
              accessibilityLabel={pickup ? `Change pickup location: ${pickup.name}` : "Choose pickup location"}
              accessibilityRole="button"
              disabled={isBusy}
              onPress={() => setIsPickingLocation(true)}
              style={styles.locationButton}
            >
              <Text style={styles.locationName}>{pickup?.name ?? "Search for a public pickup spot"}</Text>
              <Text style={styles.hint}>{pickup?.address ?? "Find a place near Stanford with MapTiler"}</Text>
              {pickup?.instructions ? <Text style={styles.hint}>{pickup.instructions}</Text> : null}
            </TouchableOpacity>
            {pickup ? (
              <TouchableOpacity
                accessibilityRole="button"
                disabled={isBusy}
                onPress={() => setPickup(null)}
                style={styles.linkButton}
              >
                <Text style={styles.hint}>Remove location</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.dangerZone}>
            <Text style={styles.label}>Delete shop</Text>
            <Text style={styles.hint}>
              Permanently removes this shop for everyone. This cannot be undone.
            </Text>
            <Button variant="danger" disabled={isBusy} loading={isDeleting} onPress={confirmDelete}>
              Delete shop
            </Button>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          {error ? <ErrorMessage message={error} /> : null}
          <Button disabled={isBusy || !hasChanges} loading={isSaving} onPress={() => void save()}>
            Save changes
          </Button>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={isPickingLocation} animationType="slide" onRequestClose={() => setIsPickingLocation(false)}>
        {isPickingLocation ? (
          <PickupLocationPicker
            initialSelection={pickup}
            onCancel={() => setIsPickingLocation(false)}
            onSelect={(selection) => {
              setPickup(selection);
              setIsPickingLocation(false);
            }}
          />
        ) : null}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  centerState: { gap: 14, justifyContent: "center", padding: 24 },
  content: { padding: 20, gap: 18 },
  navBar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 52,
    paddingHorizontal: 20,
  },
  navCancel: { color: "#111111", fontSize: 15 },
  navTitle: { color: "#111111", fontSize: 17, fontWeight: "600" },
  navSave: { color: "#111111", fontSize: 15, fontWeight: "600" },
  disabledText: { color: "#A8A8A8" },
  cancelButton: { justifyContent: "center", minHeight: 44, minWidth: 52 },
  saveButton: { alignItems: "flex-end", justifyContent: "center", minHeight: 44, minWidth: 52 },
  field: { gap: 6 },
  labelRow: { flexDirection: "row", justifyContent: "space-between" },
  label: { color: "#111111", fontSize: 13, fontWeight: "500" },
  counter: { color: "#767676", fontSize: 12 },
  hint: { color: "#5C5C5C", fontSize: 13, lineHeight: 19 },
  input: {
    borderColor: "#CFCFCF",
    borderRadius: 10,
    borderWidth: 1,
    color: "#111111",
    fontSize: 15,
    height: 44,
    paddingHorizontal: 12,
  },
  textarea: {
    borderColor: "#CFCFCF",
    borderRadius: 10,
    borderWidth: 1,
    color: "#111111",
    fontSize: 15,
    minHeight: 96,
    paddingHorizontal: 12,
    paddingTop: 10,
    textAlignVertical: "top",
  },
  locationButton: { borderColor: "#CFCFCF", borderRadius: 10, borderWidth: 1, gap: 6, minHeight: 64, padding: 14 },
  locationName: { color: "#111111", fontSize: 15, fontWeight: "500" },
  linkButton: { alignSelf: "flex-start", justifyContent: "center", minHeight: 44 },
  removeText: { color: "#9A3412", fontSize: 14 },
  dangerZone: {
    borderColor: "#FECDCA",
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    marginTop: 8,
    padding: 14,
  },
  footer: { borderTopColor: "#E0E0E0", borderTopWidth: 1, gap: 10, paddingHorizontal: 20, paddingVertical: 12 },
});
