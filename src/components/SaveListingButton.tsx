import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "./Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  addToCollection,
  type Collection,
  createCollection,
  fetchCollections,
  fetchListingSaveState,
  removeFromCollection,
  saveListing,
  unsaveListing,
} from "../lib/collections";
import { supabase } from "../lib/supabase";
import { useAccessibility, useSheetAnimation } from "../providers/AccessibilityProvider";
import { useAuth } from "../providers/AuthProvider";
import { PREVIEW_SAVED_IDS } from "../lib/preview-data";
import CollectionNameDialog from "./CollectionNameDialog";
import { useGuestSignIn } from "./GuestPreviewBanner";
import { ErrorMessage } from "./ui";
import { tapFeedback } from "../lib/haptics";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

/**
 * Bookmark button for a listing. Tapping saves it and opens a sheet to file it
 * into collections; tapping a saved bookmark unsaves it (asking first if it is in
 * any collections). Long-press a saved bookmark to change its collections.
 */
type SaveListingButtonProps = {
  listingId: string;
  /** Known saved state (e.g. from a list that loaded it in bulk); skips the per-button lookup. */
  initialSaved?: boolean;
  /** Smaller button for listing cards. */
  compact?: boolean;
};

export default function SaveListingButton({ listingId, initialSaved, compact = false }: SaveListingButtonProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  const { promptSignIn } = useGuestSignIn();
  const userId = user?.id ?? null;
  const [saved, setSaved] = useState(initialSaved ?? false);
  const [memberOf, setMemberOf] = useState<string[]>([]);
  const [isReady, setIsReady] = useState(initialSaved !== undefined);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { announce } = useAccessibility();

  useEffect(() => {
    if (initialSaved !== undefined) setSaved(initialSaved);
  }, [initialSaved]);

  useEffect(() => {
    if (!userId || initialSaved !== undefined) return;
    let cancelled = false;
    fetchListingSaveState(supabase, userId, listingId)
      .then((state) => {
        if (cancelled) return;
        setSaved(state.saved);
        setMemberOf(state.collectionIds);
      })
      .catch(() => {
        // Leave the button usable; saving will surface any real error.
      })
      .finally(() => {
        if (!cancelled) setIsReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, listingId, initialSaved]);

  if (!userId) {
    if (!isGuest) return null;
    // Guest preview: the same button, showing sample saves.
    const previewSaved = PREVIEW_SAVED_IDS.includes(listingId);
    return (
      <TouchableOpacity
        accessibilityHint="Sign in to save items"
        accessibilityLabel={previewSaved ? "Saved" : "Save"}
        accessibilityRole="button"
        hitSlop={6}
        onPress={() => promptSignIn("save items")}
        style={[styles.circleBtn, compact && styles.circleBtnCompact]}
      >
        <Ionicons color={colors.text} name={previewSaved ? "bookmark" : "bookmark-outline"} size={compact ? 16 : 20} />
      </TouchableOpacity>
    );
  }

  async function save() {
    if (!userId) return;
    setSaved(true);
    try {
      await saveListing(supabase, userId, listingId);
      tapFeedback();
      announce("Saved");
    } catch (error) {
      setSaved(false);
      Alert.alert("Couldn't save", messageFrom(error));
      return;
    }
    setIsSheetOpen(true);
  }

  async function unsave() {
    if (!userId) return;
    setSaved(false);
    try {
      await unsaveListing(supabase, userId, listingId);
      setMemberOf([]);
      tapFeedback();
      announce("Removed from saved");
    } catch (error) {
      setSaved(true);
      Alert.alert("Couldn't remove", messageFrom(error));
    }
  }

  async function onPress() {
    if (!userId) return;
    if (!saved) return save();
    // Lists that load saved state in bulk don't know the collections yet; check first,
    // so removing never silently takes an item out of someone's collections.
    let inCollections = memberOf;
    try {
      const state = await fetchListingSaveState(supabase, userId, listingId);
      inCollections = state.collectionIds;
      setMemberOf(inCollections);
    } catch {
      // Fall back to what we know.
    }
    if (inCollections.length === 0) return unsave();
    Alert.alert(
      "Remove from saved?",
      `It will also be removed from ${inCollections.length === 1 ? "1 collection" : `${inCollections.length} collections`}.`,
      [
        { style: "cancel", text: "Cancel" },
        { text: "Change collections", onPress: () => setIsSheetOpen(true) },
        { onPress: () => void unsave(), style: "destructive", text: "Remove" },
      ],
    );
  }

  return (
    <>
      <TouchableOpacity
        accessibilityActions={saved ? [{ name: "longpress", label: "Choose collections" }] : undefined}
        accessibilityHint={saved ? "Removes this item from saved" : "Saves this item"}
        accessibilityLabel={saved ? "Saved" : "Save"}
        accessibilityRole="button"
        accessibilityState={{ selected: saved, busy: !isReady }}
        disabled={!isReady}
        hitSlop={6}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === "longpress" && setIsSheetOpen(true)}
        onLongPress={() => saved && setIsSheetOpen(true)}
        onPress={() => void onPress()}
        style={[styles.circleBtn, compact && styles.circleBtnCompact]}
      >
        <Ionicons color={colors.text} name={saved ? "bookmark" : "bookmark-outline"} size={compact ? 16 : 20} />
      </TouchableOpacity>
      <SaveToCollectionSheet
        listingId={listingId}
        memberOf={memberOf}
        onChangeMembership={setMemberOf}
        onChangeSaved={setSaved}
        onClose={() => setIsSheetOpen(false)}
        saved={saved}
        userId={userId}
        visible={isSheetOpen}
      />
    </>
  );
}

type SheetProps = {
  visible: boolean;
  userId: string;
  listingId: string;
  saved: boolean;
  memberOf: string[];
  onChangeSaved: (saved: boolean) => void;
  onChangeMembership: (collectionIds: string[]) => void;
  onClose: () => void;
};

function SaveToCollectionSheet({
  visible,
  userId,
  listingId,
  saved,
  memberOf,
  onChangeSaved,
  onChangeMembership,
  onClose,
}: SheetProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isNaming, setIsNaming] = useState(false);
  const sheetAnimation = useSheetAnimation();
  const { announce } = useAccessibility();
  const nameOf = (id: string) => collections.find((c) => c.id === id)?.name ?? "collection";

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [loaded, state] = await Promise.all([
        fetchCollections(supabase, userId),
        fetchListingSaveState(supabase, userId, listingId),
      ]);
      setCollections(loaded);
      onChangeMembership(state.collectionIds);
    } catch (loadError) {
      setError(messageFrom(loadError));
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, listingId]);

  useEffect(() => {
    if (visible) void load();
  }, [visible, load]);

  async function toggleCollection(collectionId: string) {
    if (busyId) return;
    const isMember = memberOf.includes(collectionId);
    setBusyId(collectionId);
    setError(null);
    try {
      if (isMember) {
        await removeFromCollection(supabase, collectionId, listingId);
        onChangeMembership(memberOf.filter((id) => id !== collectionId));
        announce(`Removed from ${nameOf(collectionId)}`);
      } else {
        // A collection holds saved items, so make sure this one is saved.
        if (!saved) {
          await saveListing(supabase, userId, listingId);
          onChangeSaved(true);
        }
        await addToCollection(supabase, userId, collectionId, listingId);
        onChangeMembership([...memberOf, collectionId]);
        announce(`Added to ${nameOf(collectionId)}`);
      }
    } catch (toggleError) {
      setError(messageFrom(toggleError));
    } finally {
      setBusyId(null);
    }
  }

  async function removeFromSaved() {
    setBusyId("saved");
    setError(null);
    try {
      await unsaveListing(supabase, userId, listingId);
      onChangeSaved(false);
      onChangeMembership([]);
      announce("Removed from saved");
      onClose();
    } catch (unsaveError) {
      setError(messageFrom(unsaveError));
    } finally {
      setBusyId(null);
    }
  }

  function confirmRemoveFromSaved() {
    if (memberOf.length === 0) {
      void removeFromSaved();
      return;
    }
    Alert.alert(
      "Remove from saved?",
      `It will also be removed from ${memberOf.length === 1 ? "1 collection" : `${memberOf.length} collections`}.`,
      [
        { style: "cancel", text: "Cancel" },
        { onPress: () => void removeFromSaved(), style: "destructive", text: "Remove" },
      ],
    );
  }

  async function createAndAdd(name: string) {
    const created = await createCollection(supabase, userId, name);
    if (!saved) {
      await saveListing(supabase, userId, listingId);
      onChangeSaved(true);
    }
    await addToCollection(supabase, userId, created.id, listingId);
    setCollections((current) => [...current, { ...created, listingIds: [listingId] }]);
    onChangeMembership([...memberOf, created.id]);
    announce(`Added to new collection ${created.name}`);
    setIsNaming(false);
  }

  return (
    <Modal animationType={sheetAnimation} onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <SafeAreaView accessibilityViewIsModal edges={["bottom"]} style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.sheetHeader}>
            <View style={styles.savedBadge}>
              <Ionicons color={colors.onInk} name={saved ? "checkmark" : "bookmark-outline"} size={14} />
            </View>
            <Text accessibilityRole="header" style={styles.sheetTitle}>
              {saved ? "Saved" : "Not saved"}
            </Text>
            <TouchableOpacity accessibilityRole="button" hitSlop={8} onPress={onClose} style={styles.doneBtn}>
              <Text style={styles.doneText}>Done</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.sheetSubtitle}>Add it to a collection to find it faster later.</Text>

          {error ? <ErrorMessage message={error} /> : null}

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setIsNaming(true)}
              style={styles.row}
            >
              <View style={[styles.rowIcon, styles.newIcon]}>
                <Ionicons color={colors.text} name="add" size={22} />
              </View>
              <Text style={styles.rowLabel}>New collection</Text>
            </TouchableOpacity>

            {isLoading && collections.length === 0 ? (
              <ActivityIndicator color={colors.text} style={styles.loader} />
            ) : null}

            {collections.map((collection) => {
              const checked = memberOf.includes(collection.id);
              return (
                <TouchableOpacity
                  accessibilityLabel={collection.name}
                  accessibilityRole="checkbox"
                  accessibilityState={{ busy: busyId === collection.id, checked }}
                  disabled={busyId !== null}
                  key={collection.id}
                  onPress={() => void toggleCollection(collection.id)}
                  style={styles.row}
                >
                  <View style={styles.rowIcon}>
                    <Ionicons color={colors.link} name="albums-outline" size={20} />
                  </View>
                  <Text numberOfLines={1} style={styles.rowLabel}>{collection.name}</Text>
                  {busyId === collection.id ? (
                    <ActivityIndicator color={colors.text} size="small" />
                  ) : (
                    <Ionicons
                      color={checked ? colors.ink : colors.borderStrong}
                      name={checked ? "checkmark-circle" : "ellipse-outline"}
                      size={24}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {saved ? (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={busyId !== null}
              onPress={confirmRemoveFromSaved}
              style={styles.removeBtn}
            >
              <Text style={styles.removeText}>Remove from saved</Text>
            </TouchableOpacity>
          ) : null}
        </SafeAreaView>
      </View>

      <CollectionNameDialog
        confirmLabel="Create"
        existingNames={collections.map((c) => c.name)}
        onCancel={() => setIsNaming(false)}
        onSubmit={createAndAdd}
        title="New collection"
        visible={isNaming}
      />
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  circleBtn: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    width: 40,
    elevation: 2,
  },
  circleBtnCompact: { borderRadius: 16, height: 32, width: 32 },
  backdrop: { backgroundColor: colors.backdrop, flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "75%",
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  handle: { alignSelf: "center", backgroundColor: colors.border, borderRadius: 3, height: 5, marginBottom: 12, width: 40 },
  sheetHeader: { alignItems: "center", flexDirection: "row", gap: 10 },
  savedBadge: {
    alignItems: "center",
    backgroundColor: colors.ink,
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  sheetTitle: { color: colors.text, flex: 1, fontSize: 18, fontWeight: "700" },
  doneBtn: { minHeight: 44, justifyContent: "center", paddingLeft: 12 },
  doneText: { color: colors.text, fontSize: 15, fontWeight: "600" },
  sheetSubtitle: { color: colors.textSecondary, fontSize: 13, marginBottom: 8 },
  list: { flexGrow: 0 },
  listContent: { paddingBottom: 8 },
  row: { alignItems: "center", flexDirection: "row", gap: 12, minHeight: 56 },
  rowIcon: {
    alignItems: "center",
    backgroundColor: colors.accentSurface,
    borderRadius: 12,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  newIcon: { backgroundColor: colors.surfaceMuted },
  rowLabel: { color: colors.text, flex: 1, fontSize: 15, fontWeight: "500" },
  loader: { marginVertical: 12 },
  removeBtn: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, paddingVertical: 14 },
  removeText: { color: colors.danger, fontSize: 15, fontWeight: "500" },
});
