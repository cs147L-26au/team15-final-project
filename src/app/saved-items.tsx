import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useFocusEffect } from "expo-router";
import ScreenHeader from "../components/ScreenHeader";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Text } from "../components/Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import CollectionNameDialog from "../components/CollectionNameDialog";
import EmptyState from "../components/EmptyState";
import { useGuestSignIn } from "../components/GuestPreviewBanner";
import { CollectionsArt } from "../components/illustrations/EmptyArt";
import ListingCard, { CardCornerButton } from "../components/ListingCard";
import PhotoCollage from "../components/PhotoCollage";
import type { Status } from "../lib/listing-display";
import { PREVIEW_COLLECTIONS, previewSavedListings, UI_FIXTURES } from "../lib/preview-data";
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
import { type Colors, space, typography } from "../theme";

const STATUS_LABEL: Record<string, Status> = { available: "Available", reserved: "Reserved", sold: "Sold" };
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

export default function SavedItemsScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  const { promptSignIn } = useGuestSignIn();
  const { width } = useWindowDimensions();
  const userId = user?.id ?? null;
  const [saved, setSaved] = useState<SavedListing[]>([]);
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [imageUrls, setImageUrls] = useState<Map<string, string>>(new Map());
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNaming, setIsNaming] = useState(false);

  // Fixture builds show sample saves in guest preview (DESIGN_SYSTEM.md, "Visual testing").
  const isFixture = !userId && isGuest && UI_FIXTURES;

  const load = useCallback(
    async (refreshing = false) => {
      if (isFixture) {
        const sample = previewSavedListings();
        setSaved(sample);
        setCollections(
          summarizeCollections(
            PREVIEW_COLLECTIONS.map((c) => ({ ...c, createdAt: "" })),
            previewSavedListings(PREVIEW_COLLECTIONS.flatMap((c) => c.listingIds)),
          ),
        );
        const urls = sample.concat(previewSavedListings(PREVIEW_COLLECTIONS.flatMap((c) => c.listingIds)));
        setImageUrls(new Map(urls.filter((l) => l.imagePath).map((l) => [l.imagePath!, l.imagePath!])));
        setHasLoaded(true);
        return;
      }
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
    [userId, isFixture],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!user && !isFixture) {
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
    if (isFixture) return promptSignIn("change your saved items");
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

  function startNew() {
    if (isFixture) return promptSignIn("create collections");
    setIsNaming(true);
  }

  async function create(name: string) {
    if (!userId) return;
    const created = await createCollection(supabase, userId, name);
    setIsNaming(false);
    router.push({ pathname: "/collection", params: { id: created.id } });
  }

  const isFirstLoad = !hasLoaded && saved.length === 0;
  const tileSize = Math.floor((width - space.screen * 2 - space.grid) / 2);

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
                const covers = collection.coverPaths.map((p) => imageUrls.get(p)).filter((u): u is string => Boolean(u));
                return (
                  <TouchableOpacity
                    accessibilityLabel={`${collection.name}, ${collection.itemCount} ${collection.itemCount === 1 ? "item" : "items"}`}
                    accessibilityRole="button"
                    key={collection.id}
                    onPress={() => router.push({ pathname: "/collection", params: { id: collection.id } })}
                    style={styles.tile}
                  >
                    <View style={styles.tileCoverWrap}>
                      <PhotoCollage
                        fallback={<Ionicons color={colors.textMuted} name="albums-outline" size={28} />}
                        size={tileSize}
                        uris={covers}
                      />
                    </View>
                    <Text numberOfLines={1} style={styles.tileName}>{collection.name}</Text>
                    <Text style={styles.tileMeta}>
                      {collection.itemCount} {collection.itemCount === 1 ? "item" : "items"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <TouchableOpacity
                accessibilityRole="button"
                onPress={startNew}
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
              <EmptyState
                action={{ label: "Browse listings", onPress: () => router.dismissTo("/(tabs)"), variant: "secondary" }}
                art={<CollectionsArt />}
                body="Tap the bookmark on any listing to save it here, then sort it into collections."
                title="Nothing saved yet"
              />
            ) : (
              <View style={styles.cards}>
                {saved.map((listing) => (
                  <ListingCard
                    corner={
                      <CardCornerButton icon="bookmark" label={`Remove ${listing.name} from saved`} onPress={() => confirmUnsave(listing)} />
                    }
                    key={listing.id}
                    listing={{
                      id: listing.id,
                      name: listing.name,
                      priceCents: listing.priceCents,
                      statusLabel: STATUS_LABEL[listing.status] ?? "Available",
                      tags: [],
                      imageUrl: listing.imagePath ? imageUrls.get(listing.imagePath) ?? null : null,
                    }}
                  />
                ))}
              </View>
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
  sectionTitle: { ...typography.heading, color: colors.text },
  sectionMeta: { color: colors.textMuted, fontSize: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.grid },
  cards: { columnGap: space.grid, flexDirection: "row", flexWrap: "wrap", rowGap: 20 },
  tile: { gap: 2, width: "48%" },
  tileCoverWrap: { marginBottom: 6 },
  tileCover: { aspectRatio: 1, backgroundColor: colors.surfaceStrong, borderRadius: 12, marginBottom: 6, width: "100%" },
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
});
