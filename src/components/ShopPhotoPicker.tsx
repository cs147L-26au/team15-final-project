import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { prepareShopPhoto, removePreparedPhoto, type ShopPhoto } from "../lib/shop-photo";

type Props = {
  value: ShopPhoto | null;
  disabled: boolean;
  onChange: (photo: ShopPhoto | null) => void;
  onBusyChange: (busy: boolean) => void;
  onError: (message: string | null) => void;
  /** Shown in the preview when no new photo is selected, e.g. an existing cover. */
  currentPreview?: ReactNode;
};

export default function ShopPhotoPicker({ value, disabled, onChange, onBusyChange, onError, currentPreview }: Props) {
  const busy = useRef(false);
  const mounted = useRef(true);
  const [isProcessing, setIsProcessing] = useState(false);

  async function applyResult(result: ImagePicker.ImagePickerResult) {
    if (result.canceled || !result.assets[0] || !mounted.current) return;
    const photo = await prepareShopPhoto(result.assets[0]);
    if (!mounted.current) removePreparedPhoto(photo);
    else onChange(photo);
  }

  // Android may recreate the activity while its system camera/picker is open.
  useEffect(() => {
    mounted.current = true;
    if (Platform.OS === "android") {
      void ImagePicker.getPendingResultAsync().then(async (result) => {
        if (!mounted.current || !result || busy.current) return;
        if ("code" in result) { onError("The photo picker could not finish. Please choose your photo again."); return; }
        busy.current = true;
        setIsProcessing(true);
        onBusyChange(true);
        try { await applyResult(result); }
        catch { if (mounted.current) onError("Could not recover the selected photo. Please choose it again."); }
        finally { busy.current = false; if (mounted.current) { setIsProcessing(false); onBusyChange(false); } }
      }).catch(() => { if (mounted.current) onError("Could not restore the photo picker. Please choose a photo again."); });
    }
    return () => { mounted.current = false; };
    // The form supplies stable callbacks. Recover once when the picker mounts.
  }, []);

  function cameraFallback(permanentlyDenied: boolean) {
    Alert.alert(
      "Camera unavailable",
      permanentlyDenied
        ? "You can choose a photo from your library, or allow camera access in Settings."
        : "You can still add a cover photo from your photo library.",
      [
        { text: "Cancel", style: "cancel" },
        ...(permanentlyDenied ? [{ text: "Open Settings", onPress: () => { void Linking.openSettings().catch(() => onError("Open your phone's Settings to allow camera access.")); } }] : []),
        { text: "Photo library", onPress: () => { void choosePhoto("library"); } },
      ],
    );
  }

  async function choosePhoto(source: "camera" | "library") {
    if (busy.current || disabled) return;
    busy.current = true;
    setIsProcessing(true);
    onBusyChange(true);
    onError(null);
    try {
      if (source === "camera") {
        let permission = await ImagePicker.getCameraPermissionsAsync();
        if (!permission.granted && permission.canAskAgain) permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) { cameraFallback(!permission.canAskAgain); return; }
      }
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ["images"],
        allowsMultipleSelection: false,
        // Keep the whole image; the cover preview uses a centered crop.
        allowsEditing: false,
        quality: 1,
        exif: false,
      };
      // The system image-only library picker does not need full library access.
      const result = source === "camera"
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      await applyResult(result);
    } catch (error) {
      if (!mounted.current) return;
      if (source === "camera") cameraFallback(false);
      onError(error instanceof Error && error.message.includes("too large")
        ? error.message : "Could not open or prepare this photo. Try the photo library or choose another image.");
    } finally {
      busy.current = false;
      if (mounted.current) { setIsProcessing(false); onBusyChange(false); }
    }
  }

  return (
    <View style={styles.group}>
      <Text style={styles.label}>Cover photo <Text style={styles.hint}>(optional)</Text></Text>
      <View style={[styles.preview, !value && !currentPreview && styles.empty]}>
        {value ? <Image source={{ uri: value.uri }} accessibilityLabel="Selected shop cover photo" resizeMode="cover" style={StyleSheet.absoluteFill} /> : currentPreview ? currentPreview : <>
          <Ionicons name="image-outline" size={32} color="#5C5C5C" />
          <Text style={styles.hint}>Show buyers a little of your shop</Text>
        </>}
        {isProcessing ? <View style={styles.processing}><ActivityIndicator color="#111111" /><Text style={styles.label}>Preparing photo…</Text></View> : null}
      </View>
      <View style={styles.actions}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={value ? "Retake shop cover photo" : "Take shop cover photo"} accessibilityState={{ disabled }} disabled={disabled} onPress={() => void choosePhoto("camera")} style={[styles.action, disabled && styles.disabled]}>
          <Ionicons name="camera-outline" size={20} color="#111111" /><Text style={styles.actionText}>{value ? "Retake photo" : "Camera"}</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={value ? "Replace shop cover from photo library" : "Choose shop cover from photo library"} accessibilityState={{ disabled }} disabled={disabled} onPress={() => void choosePhoto("library")} style={[styles.action, disabled && styles.disabled]}>
          <Ionicons name="images-outline" size={20} color="#111111" /><Text style={styles.actionText}>Photo library</Text>
        </TouchableOpacity>
      </View>
      {value ? <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={() => onChange(null)} style={styles.remove}><Text style={styles.removeText}>Remove photo</Text></TouchableOpacity> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  label: { color: "#111111", fontSize: 14, fontWeight: "500" },
  hint: { color: "#5C5C5C", fontSize: 13, fontWeight: "400" },
  preview: { width: "100%", aspectRatio: 16 / 9, backgroundColor: "#F7F7F7", borderRadius: 12, overflow: "hidden", alignItems: "center", justifyContent: "center", gap: 8 },
  empty: { borderWidth: 1, borderStyle: "dashed", borderColor: "#A8A8A8" },
  processing: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(255,255,255,0.85)", alignItems: "center", justifyContent: "center", gap: 10 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  action: { flex: 1, minWidth: 130, minHeight: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: "#CFCFCF", borderRadius: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  actionText: { color: "#111111", fontSize: 14, fontWeight: "500" },
  remove: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  removeText: { color: "#9A3412", fontSize: 14 },
  disabled: { opacity: 0.45 },
});
