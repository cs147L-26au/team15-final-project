import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useFocusEffect } from "expo-router";
import ScreenHeader from "../components/ScreenHeader";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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
  createCollection,
  fetchCollections,
  fetchSavedListings,
  type SavedListing,
  signImagePaths,
  summarizeCollections,
  unsaveListing,
} from "../lib/collections";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/AuthProvider";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

export default function SavedItemsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  const userId = user?.id ?? null;
  const [saved, setSaved] = useState<SavedListing[]>([]);
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [imageUrls, setImageUrls] = useState<Map<string, string>>(new Map());
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNaming, setIsNaming] = useState(false);

  const load = useCallback(
    async (refreshing = false) => {
      if (!userId) return;
      if (refreshing) setIsRefreshing(true);
      setError(null);
      try {
        const [savedListings, rawCollections] = await Promise.all([
          fetchSavedListings(supabase, userId),
          fetchCollections(supabase, userId),
        ]);
        setSaved(savedListings);
        setCollections(summarizeCollections(rawCollections, savedListings));
        setImageUrls(await signImagePaths(supabase, savedListings.map((l) => l.imagePath)));
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load your saved items.");
      } finally {
        setHasLoaded(true);
        setIsRefreshing(false);
      }
    },
    [userId],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!user) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }

  async function unsave(listing: SavedListing) {
    if (!userId) return;
    const previous = { saved, collections };
    // Optimistic: drop it now, restore if the request fails.
    setSaved((current) => current.filter((l) => l.id !== listing.id));
    setCollections((current) =>
      current.map((c) =>
        c.listingIds.includes(listing.id)
          ? { ...c, itemCount: c.itemCount - 1, listingIds: c.listingIds.filter((id) => id !== listing.id) }
          : c,
      ),
    );
    try {
      await unsaveListing(supabase, userId, listing.id);
      void load();
    } catch (unsaveError) {
      setSaved(previous.saved);
      setCollections(previous.collections);
      Alert.alert("Couldn't remove", unsaveError instanceof Error ? unsaveError.message : "Please try again.");
    }
  }

  function confirmUnsave(listing: SavedListing) {
    const inCollections = collections.filter((c) => c.listingIds.includes(listing.id)).length;
    if (inCollections === 0) {
      void unsave(listing);
      return;
    }
    Alert.alert(
      "Remove from saved?",
      `"${listing.name}" will also be removed from ${inCollections === 1 ? "1 collection" : `${inCollections} collections`}.`,
      [
        { style: "cancel", text: "Cancel" },
        { onPress: () => void unsave(listing), style: "destructive", text: "Remove" },
      ],
    );
  }

  async function create(name: string) {
    if (!userId) return;
    const created = await createCollection(supabase, userId, name);
    setIsNaming(false);
    router.push({ pathname: "/collection", params: { id: created.id } });
  }

  const isFirstLoad = !hasLoaded && saved.length === 0;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenHeader backTo="/(tabs)/profile" inset title="Saved" />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl onRefresh={() => void load(true)} refreshing={isRefreshing} tintColor={colors.text} />
        }
      >
        {error ? <ErrorMessage message={error} /> : null}

        {isFirstLoad ? (
          <ActivityIndicator color={colors.text} size="large" style={styles.loader} />
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Collections</Text>
              <Text style={styles.sectionMeta}>Only you can see these</Text>
            </View>
            <View style={styles.grid}>
              {collections.map((collection) => {
                const cover = collection.coverPath ? imageUrls.get(collection.coverPath) : undefined;
                return (
                  <TouchableOpacity
                    accessibilityLabel={`${collection.name}, ${collection.itemCount} ${collection.itemCount === 1 ? "item" : "items"}`}
                    accessibilityRole="button"
                    key={collection.id}
                    onPress={() => router.push({ pathname: "/collection", params: { id: collection.id } })}
                    style={styles.tile}
                  >
                    {cover ? (
                      <Image source={{ uri: cover }} style={styles.tileCover} />
                    ) : (
                      <View style={[styles.tileCover, styles.tileCoverEmpty]}>
                        <Ionicons color={colors.link} name="albums-outline" size={28} />
                      </View>
                    )}
                    <Text numberOfLines={1} style={styles.tileName}>{collection.name}</Text>
                    <Text style={styles.tileMeta}>
                      {collection.itemCount} {collection.itemCount === 1 ? "item" : "items"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setIsNaming(true)}
                style={styles.tile}
              >
                <View style={[styles.tileCover, styles.newTile]}>
                  <Ionicons color={colors.text} name="add" size={30} />
                </View>
                <Text style={styles.tileName}>New collection</Text>
                <Text style={styles.tileMeta}>
                  {collections.length === 0 ? "e.g. Dorm ideas" : "Group your saves"}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.sectionHeader, styles.sectionSpaced]}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>All saved ({saved.length})</Text>
            </View>
            {saved.length === 0 ? (
              <View style={styles.empty}>
                <View style={styles.emptyIcon}>
                  <Ionicons color={colors.link} name="bookmark-outline" size={26} />
                </View>
                <Text style={styles.emptyTitle}>Nothing saved yet</Text>
                <Text style={styles.emptyText}>
                  Tap the bookmark on any listing to save it here, then sort it into collections.
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => router.dismissTo("/(tabs)")}
                  style={styles.browseButton}
                >
                  <Text style={styles.browseText}>Browse listings</Text>
                </TouchableOpacity>
              </View>
            ) : (
              saved.map((listing) => (
                <SavedListingRow
                  action={
                    <TouchableOpacity
                      accessibilityLabel={`Remove ${listing.name} from saved`}
                      accessibilityRole="button"
                      hitSlop={8}
                      onPress={() => confirmUnsave(listing)}
                      style={styles.rowAction}
                    >
                      <Ionicons color={colors.text} name="bookmark" size={20} />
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
        confirmLabel="Create"
        existingNames={collections.map((c) => c.name)}
        onCancel={() => setIsNaming(false)}
        onSubmit={create}
        title="New collection"
        visible={isNaming}
      />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { backgroundColor: colors.background, flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  loader: { marginTop: 80 },
  sectionHeader: { alignItems: "baseline", flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  sectionSpaced: { marginTop: 28, marginBottom: 4 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: "600" },
  sectionMeta: { color: colors.textMuted, fontSize: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: { gap: 2, width: "48%" },
  tileCover: { aspectRatio: 1, backgroundColor: colors.surfaceStrong, borderRadius: 12, marginBottom: 6, width: "100%" },
  tileCoverEmpty: { alignItems: "center", backgroundColor: colors.accentSurface, justifyContent: "center" },
  newTile: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.borderStrong,
    borderStyle: "dashed",
    borderWidth: 1.5,
    justifyContent: "center",
  },
  tileName: { color: colors.text, fontSize: 14, fontWeight: "600" },
  tileMeta: { color: colors.textMuted, fontSize: 12 },
  rowAction: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  empty: { alignItems: "center", gap: 8, paddingVertical: 28 },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: colors.accentSurface,
    borderRadius: 24,
    height: 56,
    justifyContent: "center",
    marginBottom: 4,
    width: 56,
  },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  emptyText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, maxWidth: 280, textAlign: "center" },
  browseButton: {
    alignItems: "center",
    borderColor: colors.ink,
    borderRadius: 18,
    borderWidth: 1,
    minHeight: 40,
    justifyContent: "center",
    marginTop: 6,
    paddingHorizontal: 18,
  },
  browseText: { color: colors.text, fontSize: 14, fontWeight: "600" },
});
