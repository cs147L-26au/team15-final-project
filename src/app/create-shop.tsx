import { Redirect, router, usePreventRemove } from "expo-router";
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

import { Button, ErrorMessage } from "../components/ui";
import PickupLocationPicker from "../components/PickupLocationPicker";
import ShopPhotoPicker from "../components/ShopPhotoPicker";
import { createShopWithPickup } from "../lib/create-shop";
import type { PickupSelection } from "../lib/maptiler";
import { supabase } from "../lib/supabase";
import { readShopPhoto, removePreparedPhoto, type ShopPhoto } from "../lib/shop-photo";
import { useAuth } from "../providers/AuthProvider";

export default function CreateShopScreen() {
  const { isGuest, user } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [pickup, setPickup] = useState<PickupSelection | null>(null);
  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const [photo, setPhoto] = useState<ShopPhoto | null>(null);
  const [isPreparingPhoto, setIsPreparingPhoto] = useState(false);
  const [allowLeave, setAllowLeave] = useState(false);
  const photoRef = useRef<ShopPhoto | null>(null);
  const saveInFlight = useRef(false);
  const isBusy = isSaving || isPreparingPhoto;
  const hasChanges = Boolean(name || description || pickup || photo);

  const changePhoto = useCallback((next: ShopPhoto | null) => {
    removePreparedPhoto(photoRef.current);
    photoRef.current = next;
    setPhoto(next);
  }, []);

  useEffect(() => () => removePreparedPhoto(photoRef.current), []);

  const disablePrevention = usePreventRemove(!allowLeave && (hasChanges || isBusy), ({ repeat }) => {
    if (isBusy) {
      Alert.alert("Please wait", isSaving ? "Your shop is being saved." : "Your photo is being prepared.");
      return;
    }
    Alert.alert("Discard this shop?", "Your unsaved details and selected photo will be removed.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => { setAllowLeave(true); repeat(); } },
    ]);
  });

  if (!user) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }

  async function saveShop() {
    if (saveInFlight.current || isPreparingPhoto) return;
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    setError(null);

    if (!user) {
      setError("Your session expired. Sign in again and retry.");
      return;
    }
    if (!trimmedName) {
      setError("Shop name is required.");
      return;
    }
    if (trimmedName.length > 80) {
      setError("Shop name must be 80 characters or fewer.");
      return;
    }
    if (trimmedDescription.length > 500) {
      setError("Description must be 500 characters or fewer.");
      return;
    }

    saveInFlight.current = true;
    setIsSaving(true);
    try {
      const data = await createShopWithPickup(supabase, {
        userId: user.id,
        name: trimmedName,
        description: trimmedDescription,
        pickup,
        cover: photo ? await readShopPhoto(photo) : undefined,
      });
      setAllowLeave(true);
      disablePrevention();
      router.replace({ pathname: "/shops/[id]", params: { id: data.id } });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save your shop. Please try again.");
    } finally {
      setIsSaving(false);
      saveInFlight.current = false;
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
          <View style={styles.navBar}>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: isBusy }} disabled={isBusy} style={styles.cancelButton} onPress={() => goBack("/(tabs)/profile")}>
              <Text style={styles.navCancel}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.navTitle}>New shop</Text>
            <TouchableOpacity
              accessibilityRole="button"
              disabled={isBusy}
              accessibilityState={{ disabled: isBusy }}
              onPress={() => void saveShop()}
              style={styles.saveButton}
            >
              {isSaving ? (
                <ActivityIndicator color="#111111" size="small" />
              ) : (
                <Text style={styles.navSave}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <ShopPhotoPicker value={photo} disabled={isBusy} onChange={changePhoto} onBusyChange={setIsPreparingPhoto} onError={setError} />

          <View style={styles.field}>
            <Text style={styles.label}>Shop name</Text>
            <TextInput
              accessibilityLabel="Shop name"
              editable={!isBusy}
              autoCapitalize="words"
              maxLength={80}
              onChangeText={setName}
              placeholder="e.g. Moving-out sale"
              placeholderTextColor="#A8A8A8"
              style={styles.input}
              value={name}
            />
          </View>

          <View style={styles.field}>
            <View style={styles.descriptionLabelRow}>
              <Text style={styles.label}>Description</Text>
              <Text style={styles.counter}>{description.length}/500</Text>
            </View>
            <TextInput
              accessibilityLabel="Shop description"
              editable={!isBusy}
              maxLength={500}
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
              accessibilityRole="button"
              accessibilityLabel={pickup ? `Change pickup location: ${pickup.name}` : "Choose pickup location"}
              disabled={isBusy}
              onPress={() => setIsPickingLocation(true)}
              style={styles.locationButton}
            >
              <Text style={styles.locationName}>{pickup?.name ?? "Search for a public pickup spot"}</Text>
              <Text style={styles.sprintNoteText}>{pickup?.address ?? "Find a place near Stanford with MapTiler"}</Text>
              {pickup?.instructions ? <Text style={styles.sprintNoteText}>{pickup.instructions}</Text> : null}
            </TouchableOpacity>
            {pickup ? <TouchableOpacity accessibilityRole="button" disabled={isBusy} onPress={() => setPickup(null)} style={styles.removeLocation}><Text style={styles.sprintNoteText}>Remove location</Text></TouchableOpacity> : null}
          </View>

        </ScrollView>
        <View style={styles.footer}>
          {error ? <ErrorMessage message={error} /> : null}
          {isSaving ? <Text accessibilityLiveRegion="polite" style={styles.sprintNoteText}>{photo ? "Saving your shop and uploading its cover photo…" : "Saving your shop…"}</Text> : null}
          <Button disabled={isBusy} loading={isSaving} onPress={() => void saveShop()}>Save shop</Button>
        </View>
      </KeyboardAvoidingView>
      <Modal visible={isPickingLocation} animationType="slide" onRequestClose={() => setIsPickingLocation(false)}>
        {isPickingLocation ? <PickupLocationPicker
          initialSelection={pickup}
          onCancel={() => setIsPickingLocation(false)}
          onSelect={(selection) => { setPickup(selection); setIsPickingLocation(false); }}
        /> : null}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 18 },
  navBar: {
    alignItems: "center",
    flexDirection: "row",
    minHeight: 52,
    paddingHorizontal: 20,
    justifyContent: "space-between",
  },
  navCancel: { fontSize: 15, color: "#111111" },
  navTitle: { fontSize: 17, fontWeight: "600", color: "#111111" },
  navSave: { fontSize: 15, fontWeight: "600", color: "#111111" },
  saveButton: { alignItems: "flex-end", justifyContent: "center", minHeight: 44, minWidth: 52 },
  cancelButton: { minHeight: 44, justifyContent: "center", minWidth: 52 },
  footer: { paddingHorizontal: 20, paddingVertical: 12, gap: 10, borderTopWidth: 1, borderTopColor: "#E0E0E0" },
  field: { gap: 6 },
  descriptionLabelRow: { flexDirection: "row", justifyContent: "space-between" },
  label: { fontSize: 13, fontWeight: "500", color: "#111111" },
  locationButton: { borderWidth: 1, borderColor: "#CFCFCF", borderRadius: 10, padding: 14, gap: 6, minHeight: 64 },
  locationName: { color: "#111111", fontSize: 15, fontWeight: "500" },
  removeLocation: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  counter: { fontSize: 12, color: "#767676" },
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
  sprintNoteText: { color: "#5C5C5C", fontSize: 13, lineHeight: 19 },
});
