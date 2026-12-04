import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import ScreenHeader, { HeaderIconButton } from "../components/ScreenHeader";
import { goBack } from "../lib/navigation";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text } from "../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import CollectionNameDialog from "../components/CollectionNameDialog";
import SavedListingRow from "../components/SavedListingRow";
import { ErrorMessage } from "../components/ui";
import {
  type CollectionSummary,
  deleteCollection,
  fetchCollections,
  fetchSavedListings,
  removeFromCollection,
  renameCollection,
  type SavedListing,
  signImagePaths,
  summarizeCollections,
} from "../lib/collections";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/AuthProvider";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function CollectionScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { isGuest, user } = useAuth();
  const userId = user?.id ?? null;
  const [collection, setCollection] = useState<CollectionSummary | null>(null);
  const [allNames, setAllNames] = useState<string[]>([]);
  const [listings, setListings] = useState<SavedListing[]>([]);
  const [imageUrls, setImageUrls] = useState<Map<string, string>>(new Map());
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);

  const load = useCallback(
    async (refreshing = false) => {
      if (!userId || !id) return;
      if (refreshing) setIsRefreshing(true);
      setError(null);
      try {
        const [saved, rawCollections] = await Promise.all([
          fetchSavedListings(supabase, userId),
          fetchCollections(supabase, userId),
        ]);
        const summaries = summarizeCollections(rawCollections, saved);
        const current = summaries.find((c) => c.id === id) ?? null;
        const byId = new Map(saved.map((listing) => [listing.id, listing]));
        const items = (current?.listingIds ?? [])
          .map((listingId) => byId.get(listingId))
          .filter((listing): listing is SavedListing => Boolean(listing));
        setCollection(current);
        setAllNames(summaries.map((c) => c.name));
        setListings(items);
        setImageUrls(await signImagePaths(supabase, items.map((l) => l.imagePath)));
      } catch (loadError) {
        setError(messageFrom(loadError));
      } finally {
        setHasLoaded(true);
        setIsRefreshing(false);
      }
    },
    [userId, id],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!user) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }

  async function remove(listing: SavedListing) {
    if (!collection) return;
    const previous = listings;
    setListings((current) => current.filter((l) => l.id !== listing.id));
    try {
      await removeFromCollection(supabase, collection.id, listing.id);
    } catch (removeError) {
      setListings(previous);
      Alert.alert("Couldn't remove", messageFrom(removeError));
    }
  }

  async function rename(name: string) {
    if (!collection) return;
    await renameCollection(supabase, collection.id, name);
    setCollection({ ...collection, name });
    setAllNames((names) => names.map((n) => (n === collection.name ? name : n)));
    setIsRenaming(false);
  }

  function confirmDelete() {
    if (!collection) return;
    Alert.alert(
      `Delete "${collection.name}"?`,
      "The items stay in your saved list.",
      [
        { style: "cancel", text: "Cancel" },
        {
          onPress: async () => {
            try {
              await deleteCollection(supabase, collection.id);
              goBack("/saved-items");
            } catch (deleteError) {
              Alert.alert("Couldn't delete", messageFrom(deleteError));
            }
          },
          style: "destructive",
          text: "Delete",
        },
      ],
    );
  }

  function openMenu() {
    if (!collection) return;
    Alert.alert(collection.name, undefined, [
      { onPress: () => setIsRenaming(true), text: "Rename" },
      { onPress: confirmDelete, style: "destructive", text: "Delete collection" },
      { style: "cancel", text: "Cancel" },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader
        backTo="/saved-items"
        inset
        right={collection ? <HeaderIconButton icon="ellipsis-horizontal" label="Collection options" onPress={openMenu} /> : null}
        title={collection?.name ?? "Collection"}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl onRefresh={() => void load(true)} refreshing={isRefreshing} tintColor={colors.text} />
        }
      >
        {error ? <ErrorMessage message={error} /> : null}

        {!hasLoaded ? (
          <ActivityIndicator color={colors.text} size="large" style={styles.loader} />
        ) : !collection ? (
          error ? null : (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>This collection no longer exists</Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => goBack("/saved-items")} style={styles.outlineButton}>
                <Text style={styles.outlineText}>Back to saved</Text>
              </TouchableOpacity>
            </View>
          )
        ) : (
          <>
            <Text style={styles.meta}>
              {listings.length} {listings.length === 1 ? "item" : "items"} · Only you can see this
            </Text>
            {listings.length === 0 ? (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons color={colors.link} name="albums-outline" size={26} />
                </View>
                <Text style={styles.emptyTitle}>No items yet</Text>
                <Text style={styles.emptyText}>
                  Open a listing, tap the bookmark, and choose “{collection.name}”.
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => router.dismissTo("/(tabs)")}
                  style={styles.outlineButton}
                >
                  <Text style={styles.outlineText}>Browse listings</Text>
                </TouchableOpacity>
              </View>
            ) : (
              listings.map((listing) => (
                <SavedListingRow
                  action={
                    <TouchableOpacity
                      accessibilityLabel={`Remove ${listing.name} from ${collection.name}`}
                      accessibilityRole="button"
                      hitSlop={8}
                      onPress={() => void remove(listing)}
                      style={styles.rowAction}
                    >
                      <Ionicons color={colors.textMuted} name="remove-circle-outline" size={22} />
                    </TouchableOpacity>
                  }
                  imageUrl={listing.imagePath ? imageUrls.get(listing.imagePath) ?? null : null}
                  key={listing.id}
                  listing={listing}
                  onPress={() => router.push({ pathname: "/item-detail", params: { id: listing.id } })}
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      <CollectionNameDialog
        confirmLabel="Save"
        existingNames={allNames}
        initialName={collection?.name}
        onCancel={() => setIsRenaming(false)}
        onSubmit={rename}
        title="Rename collection"
        visible={isRenaming}
      />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { backgroundColor: colors.background, flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  loader: { marginTop: 80 },
  meta: { color: colors.textMuted, fontSize: 13, marginBottom: 4 },
  rowAction: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  empty: { alignItems: "center", gap: 8, paddingVertical: 40 },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: colors.accentSurface,
    borderRadius: 24,
    height: 56,
    justifyContent: "center",
    marginBottom: 4,
    width: 56,
  },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700", textAlign: "center" },
  emptyText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, maxWidth: 280, textAlign: "center" },
  outlineButton: {
    alignItems: "center",
    borderColor: colors.ink,
    borderRadius: 18,
    borderWidth: 1,
    minHeight: 40,
    justifyContent: "center",
    marginTop: 6,
    paddingHorizontal: 18,
  },
  outlineText: { color: colors.text, fontSize: 14, fontWeight: "600" },
});
