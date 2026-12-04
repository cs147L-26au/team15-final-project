import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "./Typography";

import {
  type CollectionSummary,
  createCollection,
  fetchCollections,
  fetchSavedListings,
  signImagePaths,
  summarizeCollections,
} from "../lib/collections";
import { PREVIEW_SAVED_IDS, previewCollectionSummaries, previewSavedListings, UI_FIXTURES } from "../lib/preview-data";
import EmptyState from "./EmptyState";
import { CollectionsArt } from "./illustrations/EmptyArt";
import PhotoCollage from "./PhotoCollage";
import { supabase } from "../lib/supabase";
import { useAuth } from "../providers/AuthProvider";
import CollectionNameDialog from "./CollectionNameDialog";
import { useGuestSignIn } from "./GuestPreviewBanner";
import { ErrorMessage } from "./ui";
import { type Colors, typography } from "../theme";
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
  const [allSavedCovers, setAllSavedCovers] = useState<string[]>([]);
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
      const savedCovers = saved.map((l) => l.imagePath).filter((p): p is string => Boolean(p)).slice(0, 4);
      setCollections(summaries);
      setSavedCount(saved.length);
      setAllSavedCovers(savedCovers);
      onCounts?.({ collections: summaries.length, saved: saved.length });
      setImageUrls(await signImagePaths(supabase, [...savedCovers, ...summaries.flatMap((c) => c.coverPaths)]));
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

  // Cover photos as URLs. Sample collections carry theirs; real ones are signed paths.
  const urlsFor = (paths: readonly string[]) => paths.map((p) => imageUrls.get(p)).filter((u): u is string => Boolean(u));
  const shown: { id: string; name: string; itemCount: number; covers: string[] }[] = isPreview
    ? previewCollectionSummaries().map((c) => ({ ...c, covers: c.coverUrls }))
    : collections.map((c) => ({ ...c, covers: urlsFor(c.coverPaths) }));
  const shownSaved = isPreview ? PREVIEW_SAVED_IDS.length : savedCount;
  const savedCovers = isPreview
    ? previewSavedListings().map((l) => l.imagePath).filter((u): u is string => Boolean(u)).slice(0, 4)
    : urlsFor(allSavedCovers);
  const loaded = isPreview || hasLoaded;
  const isEmpty = loaded && shownSaved === 0 && shown.length === 0;
  // Fixture builds open the sample screens; the regular preview asks to sign in.
  const canOpen = !isPreview || UI_FIXTURES;
  const openSaved = () => (canOpen ? router.push("/saved-items") : promptSignIn("see your saved items"));
  const openCollection = (id: string) =>
    canOpen ? router.push({ pathname: "/collection", params: { id } }) : promptSignIn("open your collections");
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
        <EmptyState
          action={{ label: "Browse listings", onPress: () => router.dismissTo("/(tabs)"), variant: "secondary" }}
          art={<CollectionsArt />}
          body="Tap the bookmark on anything you like, then group saves into collections like “Dorm ideas.”"
          title="Start a collection"
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.row}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          <Tile
            covers={savedCovers}
            icon="bookmark"
            label={`All saved, ${shownSaved} ${shownSaved === 1 ? "item" : "items"}`}
            meta={`${shownSaved} ${shownSaved === 1 ? "item" : "items"}`}
            name="All saved"
            onPress={openSaved}
          />
          {shown.map((collection) => (
            <Tile
              key={collection.id}
              covers={collection.covers}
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
  covers,
  icon,
  label,
  meta,
  name,
  onPress,
}: {
  covers: string[];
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
      <View style={styles.coverWrap}>
        <PhotoCollage fallback={<Ionicons color={colors.textMuted} name={icon} size={26} />} size={TILE} uris={covers} />
      </View>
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
  title: { ...typography.heading, color: colors.text },
  seeAll: { color: colors.link, fontSize: 14, fontWeight: "700" },
  loader: { alignSelf: "flex-start", marginVertical: 12 },
  row: { gap: 12, paddingRight: 4 },
  tile: { width: TILE },
  cover: { backgroundColor: colors.surfaceStrong, borderRadius: 12, height: TILE, marginBottom: 6, width: TILE },
  coverWrap: { marginBottom: 6 },
  newCover: {
    alignItems: "center",
    backgroundColor: colors.background,
    borderColor: colors.borderStrong,
    borderStyle: "dashed",
    borderWidth: 1.5,
    justifyContent: "center",
  },
  tileName: { ...typography.bodyStrong, color: colors.text, fontSize: 14 },
  tileMeta: { color: colors.textSecondary, fontSize: 12 },
});
