import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from '../../components/Typography';
import CategoryCircle from '../../components/CategoryCircle';
import EmptyState from '../../components/EmptyState';
import { SearchArt } from '../../components/illustrations/EmptyArt';
import PriceTagsArt from '../../components/illustrations/PriceTagsArt';
import SearchField from '../../components/SearchField';
import SectionHeader from '../../components/SectionHeader';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import SelliHeader from '../../components/SelliHeader';
import GuestPreviewBanner from '../../components/GuestPreviewBanner';
import { useAccessibility } from '../../providers/AccessibilityProvider';
import { useAuth } from '../../providers/AuthProvider';
import ListingFiltersSheet from '../../components/ListingFiltersSheet';
import ListingCard from '../../components/ListingCard';
import SearchAlertRow from '../../components/SearchAlertRow';
import { Button, ErrorMessage } from '../../components/ui';
import { resultsAnnouncement } from '../../lib/accessibility';
import { type Status } from '../../lib/listing-display';
import { PREVIEW_LISTINGS, PREVIEW_SAVED_IDS, PREVIEW_YOU, previewPhoto, previewPostedAt, previewSeller } from '../../lib/preview-data';
import {
  applyListingFilters,
  countActiveFilters,
  DEFAULT_FILTERS,
  hasActiveFilters,
  type ListingFilters,
} from '../../lib/listing-filters';
import { KeyboardDoneBar } from "../../components/KeyboardDoneBar";
import { type Colors, radius, space, typography } from '../../theme';
import { useTheme, useThemedStyles } from "../../providers/ThemeProvider";

type BrowseListing = {
  id: string;
  name: string;
  priceCents: number;
  /** Database value (available, reserved, sold), used for filtering. */
  status: string;
  statusLabel: Status;
  condition: string;
  tags: string[];
  createdAt: string;
  imageUrl: string | null;
  /** Your own listing: shown with a "Yours" badge instead of a save button. */
  isMine: boolean;
  pickupName: string | null;
  postedAt: string;
};

const STATUS_LABEL: Record<string, Status> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
};

type ListingRow = {
  id: string;
  user_id: string;
  name: string;
  price_cents: number;
  status: string;
  condition: string;
  created_at: string;
  listing_images: { storage_path: string; position: number }[] | null;
  listing_tags: { tags: { name: string } | null }[] | null;
  pickup_locations: { label: string } | null;
};


export default function BrowseScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  const [listings, setListings] = useState<BrowseListing[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<ListingFilters>(DEFAULT_FILTERS);
  const [categories, setCategories] = useState<string[]>([]);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const loadListings = useCallback(async () => {
    if (!user) {
      // Guest preview: the same screen, with sample listings.
      if (isGuest) {
        const sample = [...PREVIEW_LISTINGS].sort((a, b) => a.hoursAgo - b.hoursAgo);
        setListings(
          sample.map((l) => ({
            id: l.id,
            name: l.name,
            priceCents: l.priceCents,
            status: l.status,
            statusLabel: STATUS_LABEL[l.status],
            condition: l.condition,
            tags: l.tags,
            createdAt: previewPostedAt(l),
            imageUrl: previewPhoto(l),
            isMine: l.sellerId === PREVIEW_YOU,
            pickupName: previewSeller(l.sellerId)?.pickup.label ?? null,
            postedAt: previewPostedAt(l),
          })),
        );
        setCategories([...new Set(sample.flatMap((l) => l.tags))].sort());
        setSavedIds(new Set(PREVIEW_SAVED_IDS));
      }
      return;
    }
    setLoadError(null);
    // Everyone's published listings, yours included, so a new post shows up here right away.
    const [{ data, error }, tagsResult] = await Promise.all([
      supabase
        .from('listings')
        .select(
          'id, user_id, name, price_cents, status, condition, created_at, listing_images(storage_path, position), listing_tags(tags(name)), pickup_locations(label)',
        )
        .not('published_at', 'is', null)
        .order('created_at', { ascending: false }),
      supabase.from('tags').select('name').order('name'),
    ]);
    // One request for which listings you saved, instead of one per card.
    void supabase
      .from('saved_items')
      .select('listing_id')
      .eq('user_id', user.id)
      .then(({ data: savedRows }) => {
        if (savedRows) setSavedIds(new Set(savedRows.map((r) => r.listing_id)));
      });
    // Categories are a nice-to-have; Browse still works if they fail to load.
    if (tagsResult.data) setCategories(tagsResult.data.map((t) => t.name));

    if (error || !data) {
      setLoadError(error?.message ?? 'Could not load listings.');
      return;
    }

    const rows = data as unknown as ListingRow[];
    const firstPaths = rows.map((l) => {
      const imgs = [...(l.listing_images ?? [])].sort((a, b) => a.position - b.position);
      return imgs[0]?.storage_path ?? null;
    });
    const pathsToSign = firstPaths.filter((p: string | null): p is string => Boolean(p));
    const urlByPath = new Map<string, string>();
    if (pathsToSign.length > 0) {
      const { data: signed } = await supabase.storage
        .from('marketplace-media')
        .createSignedUrls(pathsToSign, 3600);
      signed?.forEach((s) => {
        if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
      });
    }

    setListings(
      rows.map((l, i) => ({
        id: l.id,
        name: l.name,
        priceCents: l.price_cents,
        status: l.status,
        statusLabel: STATUS_LABEL[l.status] ?? 'Available',
        condition: l.condition,
        tags: (l.listing_tags ?? []).map((t) => t.tags?.name).filter((n): n is string => Boolean(n)),
        createdAt: l.created_at,
        imageUrl: firstPaths[i] ? urlByPath.get(firstPaths[i]!) ?? null : null,
        isMine: l.user_id === user.id,
        // Private pickup spots stay hidden by RLS, so this is null for them.
        pickupName: l.pickup_locations?.label ?? null,
        postedAt: l.created_at,
      })),
    );
  }, [user, isGuest]);

  useFocusEffect(
    useCallback(() => {
      setIsLoading(true);
      void loadListings().finally(() => setIsLoading(false));
    }, [loadListings]),
  );

  async function onRefresh() {
    setIsRefreshing(true);
    await loadListings();
    setIsRefreshing(false);
  }

  const visibleListings = useMemo(
    () => applyListingFilters(listings, filters, query),
    [listings, filters, query],
  );
  const activeFilterCount = countActiveFilters(filters);
  const isFiltering = hasActiveFilters(filters, query);
  // Only offer categories that at least one listing uses, so no chip is a dead end.
  const usedCategories = useMemo(() => {
    const used = new Set(listings.flatMap((l) => l.tags));
    return categories.filter((c) => used.has(c));
  }, [categories, listings]);

  // Tell screen reader users how many results a search or filter left, once typing pauses.
  const { announce } = useAccessibility();
  const resultCount = visibleListings.length;
  useEffect(() => {
    if (!isFiltering || isLoading) return;
    const timer = setTimeout(() => announce(resultsAnnouncement(resultCount)), 900);
    return () => clearTimeout(timer);
  }, [announce, isFiltering, isLoading, resultCount, query, filters]);

  function clearFilters() {
    setFilters(DEFAULT_FILTERS);
    setQuery('');
    announce('Filters cleared');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        // Taps on buttons and cards work while the search keyboard is open.
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        // Children: Selli header, guest banner, heading row, then the search bar (index 3).
        stickyHeaderIndices={[3]}
        refreshControl={
          user ? <RefreshControl refreshing={isRefreshing} onRefresh={() => void onRefresh()} /> : undefined
        }
      >
        <SelliHeader />
        <GuestPreviewBanner />

        {/* One compact selling action, beside the heading, so browsing leads. */}
        <View style={styles.headingRow}>
          <Text accessibilityRole="header" style={styles.title}>Discover</Text>
          <Button
            accessibilityHint="Post something for sale"
            icon="add"
            onPress={() => router.push('/add-listing')}
            size="compact"
          >
            Sell
          </Button>
        </View>

        {/* Search, filters and categories stay pinned at the top while the listings scroll. */}
        <View style={styles.stickyBar}>
          <View style={styles.searchRow}>
            <View style={styles.searchFlex}>
              <SearchField
                accessibilityLabel="Search items"
                inputAccessoryViewID="browse-keyboard"
                onChangeText={setQuery}
                placeholder="Find something good"
                value={query}
              />
            </View>
            <TouchableOpacity
              accessibilityHint="Sort and filter listings"
              accessibilityLabel={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : 'Filters'}
              accessibilityRole="button"
              onPress={() => setIsFilterSheetOpen(true)}
              style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
            >
              <Ionicons name="options-outline" size={20} color={activeFilterCount > 0 ? colors.link : colors.text} />
              {activeFilterCount > 0 ? (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>

          {usedCategories.length > 0 ? (
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="handled"
              showsHorizontalScrollIndicator={false}
              style={styles.categoryScroller}
              contentContainerStyle={styles.categoryRow}
            >
              {[null, ...usedCategories].map((category) => (
                <CategoryCircle
                  key={category ?? 'all'}
                  onPress={() => setFilters({ ...filters, tag: category })}
                  selected={filters.tag === category}
                  tag={category}
                />
              ))}
            </ScrollView>
          ) : null}
        </View>

        <SectionHeader
          action={isFiltering ? { label: 'Clear all', onPress: clearFilters } : undefined}
          title={
            isFiltering
              ? `${visibleListings.length} ${visibleListings.length === 1 ? 'result' : 'results'}`
              : 'Fresh finds'
          }
        />

        <SearchAlertRow query={query} />

        {isLoading && listings.length === 0 ? (
          <ActivityIndicator color={colors.text} style={{ marginTop: 16 }} />
        ) : null}
        {loadError ? <ErrorMessage message={loadError} /> : null}

        {!isLoading && !loadError && visibleListings.length === 0 ? (
          <EmptyState
            action={
              listings.length > 0
                ? { label: 'Clear filters', onPress: clearFilters, variant: 'secondary' }
                : { label: 'Sell something', onPress: () => router.push('/add-listing') }
            }
            art={listings.length > 0 ? <SearchArt width={150} /> : <PriceTagsArt width={150} />}
            body={
              listings.length === 0
                ? 'Be the first to post. Things from other students will show up here.'
                : 'Try a different search or fewer filters.'
            }
            title={listings.length === 0 ? 'Nothing here yet' : 'No matches'}
          />
        ) : null}

        <View style={styles.grid}>
          {visibleListings.map((l) => (
            <ListingCard initialSaved={savedIds.has(l.id)} isMine={l.isMine} key={l.id} listing={l} showSave={!l.isMine} />
          ))}
        </View>
      </ScrollView>

      <ListingFiltersSheet
        countFor={(draft) => applyListingFilters(listings, draft, query).length}
        filters={filters}
        onApply={(next) => {
          setFilters(next);
          setIsFilterSheetOpen(false);
        }}
        onClose={() => setIsFilterSheetOpen(false)}
        visible={isFilterSheetOpen}
      />
      <KeyboardDoneBar nativeID="browse-keyboard" />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    scroll: { flex: 1 },
    content: { paddingHorizontal: space.screen, paddingBottom: space.xxl, gap: space.sm },
    headingRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
    title: { ...typography.title, color: colors.text },
    // Full-bleed white so listings scroll underneath it, not through it.
    stickyBar: {
      backgroundColor: colors.background,
      marginHorizontal: -space.screen,
      paddingHorizontal: space.screen,
      paddingTop: space.xs,
      paddingBottom: space.xs,
    },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
    searchFlex: { flex: 1 },
    filterBtn: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filterBtnActive: { backgroundColor: colors.accentSurface },
    filterBadge: {
      position: 'absolute',
      top: -5,
      right: -5,
      minWidth: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: colors.background,
      paddingHorizontal: 4,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filterBadgeText: { color: colors.background, fontSize: 10, fontWeight: '800' },
    // Bleeds to the screen edges so circles scroll in from the side.
    categoryScroller: { marginHorizontal: -space.screen, marginTop: space.sm },
    categoryRow: { gap: 4, paddingHorizontal: space.screen - 6 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.grid, rowGap: space.lg },
  });
