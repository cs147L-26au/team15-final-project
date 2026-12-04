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
import EmptyState from "../components/EmptyState";
import { useGuestSignIn } from "../components/GuestPreviewBanner";
import { CollectionsArt } from "../components/illustrations/EmptyArt";
import ListingCard, { CardCornerButton } from "../components/ListingCard";
import type { Status } from "../lib/listing-display";
import { PREVIEW_COLLECTIONS, previewSavedListings, UI_FIXTURES } from "../lib/preview-data";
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
import { type Colors, space, typography } from "../theme";

const STATUS_LABEL: Record<string, Status> = { available: "Available", reserved: "Reserved", sold: "Sold" };
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function CollectionScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { isGuest, user } = useAuth();
  const { promptSignIn } = useGuestSignIn();
  const userId = user?.id ?? null;
  // Fixture builds open sample collections in guest preview (DESIGN_SYSTEM.md, "Visual testing").
  const isFixture = !userId && isGuest && UI_FIXTURES;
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
      if (isFixture) {
        const sample = PREVIEW_COLLECTIONS.find((c) => c.id === id);
        const items = previewSavedListings(sample?.listingIds ?? []);
        setCollection(sample ? summarizeCollections([{ ...sample, createdAt: "" }], items)[0] : null);
        setAllNames(PREVIEW_COLLECTIONS.map((c) => c.name));
        setListings(items);
        setImageUrls(new Map(items.filter((l) => l.imagePath).map((l) => [l.imagePath!, l.imagePath!])));
        setHasLoaded(true);
        return;
      }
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
    [userId, id, isFixture],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!user && !isFixture) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
  }

  async function remove(listing: SavedListing) {
    if (!collection) return;
    if (isFixture) return promptSignIn("change collections");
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
    if (isFixture) return promptSignIn("change collections");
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
              <EmptyState
                action={{ label: "Browse listings", onPress: () => router.dismissTo("/(tabs)"), variant: "secondary" }}
                art={<CollectionsArt />}
                body={`Open a listing, tap the bookmark, and choose “${collection.name}”.`}
                title="No items yet"
              />
            ) : (
              <View style={styles.cards}>
                {listings.map((listing) => (
                  <ListingCard
                    corner={
                      <CardCornerButton
                        icon="remove"
                        label={`Remove ${listing.name} from ${collection.name}`}
                        onPress={() => void remove(listing)}
                      />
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
  meta: { ...typography.caption, color: colors.textSecondary, marginBottom: 16 },
  cards: { columnGap: space.grid, flexDirection: "row", flexWrap: "wrap", rowGap: 20 },
  rowAction: { alignItems: "center", height: 44, justifyContent: "center", width: 44 },
  empty: { alignItems: "center", gap: 8, paddingVertical: 40 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "700", textAlign: "center" },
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
