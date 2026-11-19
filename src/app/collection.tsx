import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { goBack } from "../lib/navigation";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function CollectionScreen() {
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
      <View style={styles.navBar}>
        <TouchableOpacity
          accessibilityLabel="Back"
          accessibilityRole="button"
          onPress={() => goBack("/saved-items")}
          style={styles.navButton}
        >
          <Ionicons name="chevron-back" size={22} color="#111111" />
        </TouchableOpacity>
        <Text accessibilityRole="header" numberOfLines={1} style={styles.navTitle}>
          {collection?.name ?? "Collection"}
        </Text>
        {collection ? (
          <TouchableOpacity
            accessibilityLabel="Collection options"
            accessibilityRole="button"
            onPress={openMenu}
            style={[styles.navButton, styles.navButtonRight]}
          >
            <Ionicons name="ellipsis-horizontal" size={22} color="#111111" />
          </TouchableOpacity>
        ) : (
          <View style={styles.navButton} />
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl onRefresh={() => void load(true)} refreshing={isRefreshing} tintColor="#111111" />
        }
      >
        {error ? <ErrorMessage message={error} /> : null}

        {!hasLoaded ? (
          <ActivityIndicator color="#111111" size="large" style={styles.loader} />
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
                  <Ionicons color="#3B4E8A" name="albums-outline" size={26} />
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
                      <Ionicons color="#767676" name="remove-circle-outline" size={22} />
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

const styles = StyleSheet.create({
  safe: { backgroundColor: "#FFFFFF", flex: 1 },
  navBar: { alignItems: "center", flexDirection: "row", gap: 8, height: 44, paddingHorizontal: 20 },
  navButton: { height: 44, justifyContent: "center", width: 44 },
  navButtonRight: { alignItems: "flex-end" },
  navTitle: { color: "#111111", flex: 1, fontSize: 17, fontWeight: "600", textAlign: "center" },
  content: { padding: 20, paddingBottom: 40 },
  loader: { marginTop: 80 },
  meta: { color: "#767676", fontSize: 13, marginBottom: 4 },
  rowAction: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  empty: { alignItems: "center", gap: 8, paddingVertical: 40 },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: "#E6E9F4",
    borderRadius: 24,
    height: 56,
    justifyContent: "center",
    marginBottom: 4,
    width: 56,
  },
  emptyTitle: { color: "#111111", fontSize: 16, fontWeight: "700", textAlign: "center" },
  emptyText: { color: "#5C5C5C", fontSize: 13, lineHeight: 19, maxWidth: 280, textAlign: "center" },
  outlineButton: {
    alignItems: "center",
    borderColor: "#111111",
    borderRadius: 18,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    marginTop: 6,
    paddingHorizontal: 18,
  },
  outlineText: { color: "#111111", fontSize: 14, fontWeight: "600" },
});
