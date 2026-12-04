import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";

import {
  type CollectionSummary,
  createCollection,
  fetchCollections,
  fetchSavedListings,
  signImagePaths,
  summarizeCollections,
} from "../lib/collections";
import { PREVIEW_SAVED_IDS, previewCollectionSummaries } from "../lib/preview-data";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/AuthProvider";
import CollectionNameDialog from "./CollectionNameDialog";
import { useGuestSignIn } from "./GuestPreviewBanner";
import { ErrorMessage } from "./ui";
import { type Colors } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Props = {
  title: string;
  /** Show the number of collections next to the title. */
  showCount?: boolean;
  /** Change this to reload, e.g. on the parent's pull-to-refresh. */
  refreshKey?: number;
  /** Lets the parent show counts without loading the same data twice. */
  onCounts?: (counts: { collections: number; saved: number }) => void;
};

/** Your collections as a swipeable row, with All saved first and New at the end. */
export default function CollectionsStrip({ title, showCount = false, refreshKey = 0, onCounts }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  const { promptSignIn } = useGuestSignIn();
  const userId = user?.id ?? null;
  // Guest preview shows sample collections in the same layout.
  const isPreview = !userId && isGuest;
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [allSavedCover, setAllSavedCover] = useState<string | null>(null);
  const [imageUrls, setImageUrls] = useState<Map<string, string>>(new Map());
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isNaming, setIsNaming] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setError(null);
    try {
      const [saved, raw] = await Promise.all([
        fetchSavedListings(supabase, userId),
        fetchCollections(supabase, userId),
      ]);
      const summaries = summarizeCollections(raw, saved);
      const firstSavedImage = saved.map((l) => l.imagePath).find(Boolean) ?? null;
      setCollections(summaries);
      setSavedCount(saved.length);
      setAllSavedCover(firstSavedImage);
      onCounts?.({ collections: summaries.length, saved: saved.length });
      setImageUrls(
        await signImagePaths(supabase, [firstSavedImage, ...summaries.map((c) => c.coverPath)]),
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load your collections.");
    } finally {
      setHasLoaded(true);
    }
    // onCounts is a notification callback; reloading when it changes identity would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    if (refreshKey > 0) void load();
  }, [refreshKey, load]);

  async function create(name: string) {
    if (!userId) return;
    const created = await createCollection(supabase, userId, name);
    setIsNaming(false);
    router.push({ pathname: "/collection", params: { id: created.id } });
  }

  if (!userId && !isPreview) return null;

  const shown: { id: string; name: string; itemCount: number; coverPath: string | null }[] = isPreview
    ? previewCollectionSummaries().map((c) => ({ ...c, coverPath: null }))
    : collections;
  const shownSaved = isPreview ? PREVIEW_SAVED_IDS.length : savedCount;
  const loaded = isPreview || hasLoaded;
  const isEmpty = loaded && shownSaved === 0 && shown.length === 0;
  const coverFor = (path: string | null) => (path ? imageUrls.get(path) : undefined);
  const openSaved = () => (isPreview ? promptSignIn("see your saved items") : router.push("/saved-items"));
  const openCollection = (id: string) =>
    isPreview ? promptSignIn("open your collections") : router.push({ pathname: "/collection", params: { id } });
  const startNew = () => (isPreview ? promptSignIn("create collections") : setIsNaming(true));

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
          {showCount && loaded ? ` (${shown.length})` : ""}
        </Text>
        {!isEmpty ? (
          <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={openSaved}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? <ErrorMessage message={error} /> : null}

      {!loaded ? (
        <ActivityIndicator color={colors.text} style={styles.loader} />
      ) : isEmpty ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons color={colors.link} name="albums-outline" size={22} />
          </View>
          <View style={styles.emptyCopy}>
            <Text style={styles.emptyTitle}>Start a collection</Text>
            <Text style={styles.emptyText}>
              Tap the bookmark on any listing to save it, then group saves into collections like “Dorm ideas.”
            </Text>
            <TouchableOpacity accessibilityRole="button" onPress={() => router.dismissTo("/(tabs)")}>
              <Text style={styles.emptyLink}>Browse listings</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.row}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          <Tile
            cover={coverFor(allSavedCover)}
            icon="bookmark"
            label={`All saved, ${shownSaved} ${shownSaved === 1 ? "item" : "items"}`}
            meta={`${shownSaved} ${shownSaved === 1 ? "item" : "items"}`}
            name="All saved"
            onPress={openSaved}
          />
          {shown.map((collection) => (
            <Tile
              key={collection.id}
              cover={coverFor(collection.coverPath)}
              icon="albums-outline"
              label={`${collection.name}, ${collection.itemCount} ${collection.itemCount === 1 ? "item" : "items"}`}
              meta={`${collection.itemCount} ${collection.itemCount === 1 ? "item" : "items"}`}
              name={collection.name}
              onPress={() => openCollection(collection.id)}
            />
          ))}
          <TouchableOpacity
            accessibilityLabel="New collection"
            accessibilityRole="button"
            onPress={startNew}
            style={styles.tile}
          >
            <View style={[styles.cover, styles.newCover]}>
              <Ionicons color={colors.text} name="add" size={28} />
            </View>
            <Text numberOfLines={1} style={styles.tileName}>New collection</Text>
            <Text style={styles.tileMeta}>Group your saves</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      <CollectionNameDialog
        confirmLabel="Create"
        existingNames={collections.map((c) => c.name)}
        onCancel={() => setIsNaming(false)}
        onSubmit={create}
        title="New collection"
        visible={isNaming}
      />
    </View>
  );
}

function Tile({
  cover,
  icon,
  label,
  meta,
  name,
  onPress,
}: {
  cover: string | undefined;
  icon: "bookmark" | "albums-outline";
  label: string;
  meta: string;
  name: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <TouchableOpacity accessibilityLabel={label} accessibilityRole="button" onPress={onPress} style={styles.tile}>
      {cover ? (
        <Image source={{ uri: cover }} style={styles.cover} />
      ) : (
        <View style={[styles.cover, styles.coverEmpty]}>
          <Ionicons color={colors.link} name={icon} size={26} />
        </View>
      )}
      <Text numberOfLines={1} style={styles.tileName}>{name}</Text>
      <Text style={styles.tileMeta}>{meta}</Text>
    </TouchableOpacity>
  );
}

const TILE = 124;

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  section: { gap: 10 },
  header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  title: { color: colors.text, fontSize: 17, fontWeight: "600" },
  seeAll: { color: colors.text, fontSize: 14, fontWeight: "500", textDecorationLine: "underline" },
  loader: { alignSelf: "flex-start", marginVertical: 12 },
  row: { gap: 12, paddingRight: 4 },
  tile: { width: TILE },
  cover: { backgroundColor: colors.surfaceStrong, borderRadius: 12, height: TILE, marginBottom: 6, width: TILE },
  coverEmpty: { alignItems: "center", backgroundColor: colors.accentSurface, justifyContent: "center" },
  newCover: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderColor: colors.borderStrong,
    borderStyle: "dashed",
    borderWidth: 1.5,
    justifyContent: "center",
  },
  tileName: { color: colors.text, fontSize: 14, fontWeight: "600" },
  tileMeta: { color: colors.textSecondary, fontSize: 12 },
  empty: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    flexDirection: "row",
    gap: 12,
    padding: 14,
  },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  emptyCopy: { flex: 1, gap: 4 },
  emptyTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
  emptyText: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  emptyLink: { color: colors.text, fontSize: 13, fontWeight: "600", marginTop: 2, textDecorationLine: "underline" },
});
