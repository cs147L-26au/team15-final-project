import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import type { Status } from '../../mock-data';
import { ITEMS, ITEM_TAGS } from '../../mock-data';
import StatusPill from '../../components/StatusPill';
import ItemCard from '../../components/ItemCard';
import SelliHeader from '../../components/SelliHeader';
import GuestPreviewBanner from '../../components/GuestPreviewBanner';
import { useAccessibility } from '../../providers/AccessibilityProvider';
import { useAuth } from '../../providers/AuthProvider';
import ListingFiltersSheet from '../../components/ListingFiltersSheet';
import SaveListingButton from '../../components/SaveListingButton';
import { resultsAnnouncement } from '../../lib/accessibility';
import { listingIconName } from '../../lib/listing-display';
import {
  applyListingFilters,
  countActiveFilters,
  DEFAULT_FILTERS,
  hasActiveFilters,
  type ListingFilters,
} from '../../lib/listing-filters';

const BROWSE_TAGS = ['All', ...ITEM_TAGS.slice(0, 5)] as string[];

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
};

const STATUS_LABEL: Record<string, Status> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
};

type ListingRow = {
  id: string;
  name: string;
  price_cents: number;
  status: string;
  condition: string;
  created_at: string;
  listing_images: { storage_path: string; position: number }[] | null;
  listing_tags: { tags: { name: string } | null }[] | null;
};

function formatPrice(cents: number) {
  if (cents === 0) return 'Free';
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export default function BrowseScreen() {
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
    if (!user) return;
    setLoadError(null);
    // Published listings from other sellers; your own live in My Items.
    const [{ data, error }, tagsResult] = await Promise.all([
      supabase
        .from('listings')
        .select(
          'id, name, price_cents, status, condition, created_at, listing_images(storage_path, position), listing_tags(tags(name))',
        )
        .not('published_at', 'is', null)
        .neq('user_id', user.id)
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
      })),
    );
  }, [user]);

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
        refreshControl={
          user ? <RefreshControl refreshing={isRefreshing} onRefresh={() => void onRefresh()} /> : undefined
        }
      >
        <SelliHeader />
        <GuestPreviewBanner />
        <Text accessibilityRole="header" style={styles.title}>Browse</Text>

        {isGuest ? (
          <>
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={18} color="#5C5C5C" />
              <TextInput
                placeholder="Search items"
                placeholderTextColor="#5C5C5C"
                style={styles.searchInput}
              />
            </View>

            <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              <TouchableOpacity style={[styles.chip, { marginRight: 4 }]}>
                <Text style={styles.chipText}>Sort: Price</Text>
              </TouchableOpacity>
              {BROWSE_TAGS.map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.chip, f === 'All' && styles.chipActive]}
                >
                  <Text style={[styles.chipText, f === 'All' && styles.chipTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Recent listings</Text>

            <View style={styles.grid}>
              {ITEMS.map((item) => (
                <View key={item.id} style={styles.gridItem}>
                  <ItemCard item={item} />
                </View>
              ))}
            </View>
          </>
        ) : (
          <>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.newListingBtn}
              onPress={() => router.push('/add-listing')}
            >
              <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.newListingText}>New listing</Text>
            </TouchableOpacity>

            <View style={styles.searchRow}>
              <View style={[styles.searchBar, styles.searchBarFlex]}>
                <Ionicons name="search-outline" size={18} color="#5C5C5C" />
                <TextInput
                  accessibilityLabel="Search items"
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search items"
                  placeholderTextColor="#5C5C5C"
                  returnKeyType="search"
                  style={styles.searchInput}
                />
                {query ? (
                  <TouchableOpacity accessibilityLabel="Clear search" accessibilityRole="button" hitSlop={8} onPress={() => setQuery('')}>
                    <Ionicons name="close-circle" size={18} color="#767676" />
                  </TouchableOpacity>
                ) : null}
              </View>
              <TouchableOpacity
                accessibilityHint="Sort and filter listings"
                accessibilityLabel={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : 'Filters'}
                accessibilityRole="button"
                onPress={() => setIsFilterSheetOpen(true)}
                style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
              >
                <Ionicons name="options-outline" size={20} color={activeFilterCount > 0 ? '#FFFFFF' : '#111111'} />
                {activeFilterCount > 0 ? (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            </View>

            {usedCategories.length > 0 ? (
              <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
                {[null, ...usedCategories].map((category) => {
                  const selected = filters.tag === category;
                  return (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      key={category ?? 'all'}
                      onPress={() => setFilters({ ...filters, tag: category })}
                      style={[styles.chip, selected && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextActive]}>{category ?? 'All'}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : null}

            <View style={styles.resultsHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                {isFiltering
                  ? `${visibleListings.length} ${visibleListings.length === 1 ? 'result' : 'results'}`
                  : 'Recent listings'}
              </Text>
              {isFiltering ? (
                <TouchableOpacity accessibilityRole="button" hitSlop={8} onPress={clearFilters}>
                  <Text style={styles.clearText}>Clear all</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {isLoading && listings.length === 0 ? (
              <ActivityIndicator color="#111111" style={{ marginTop: 16 }} />
            ) : null}
            {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}

            {!isLoading && !loadError && visibleListings.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="storefront-outline" size={32} color="#767676" />
                <Text style={styles.emptyTitle}>
                  {listings.length === 0 ? 'No listings yet' : 'No matching items'}
                </Text>
                <Text style={styles.emptyDescription}>
                  {listings.length === 0
                    ? "Listings from other students will show up here. Yours are in the My Items tab."
                    : 'Try a different search or fewer filters.'}
                </Text>
                {listings.length > 0 ? (
                  <TouchableOpacity accessibilityRole="button" onPress={clearFilters} style={styles.clearBtn}>
                    <Text style={styles.clearBtnText}>Clear filters</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}

            <View style={styles.grid}>
              {visibleListings.map((l) => (
                <View key={l.id} style={styles.gridItem}>
                  <TouchableOpacity
                    accessibilityLabel={`${l.name}, ${formatPrice(l.priceCents)}, ${l.statusLabel}`}
                    accessibilityRole="button"
                    activeOpacity={0.8}
                    onPress={() => router.push({ pathname: '/item-detail', params: { id: l.id } })}
                  >
                    {l.imageUrl ? (
                      <Image source={{ uri: l.imageUrl }} style={styles.listingPhoto} />
                    ) : (
                      <View style={[styles.listingPhoto, styles.listingPhotoEmpty]}>
                        <Ionicons
                          name={listingIconName(l.tags) as React.ComponentProps<typeof Ionicons>['name']}
                          size={28}
                          color="#767676"
                        />
                      </View>
                    )}
                    <Text style={styles.listingName} numberOfLines={1}>{l.name}</Text>
                    <View style={styles.listingRow}>
                      <Text style={styles.listingPrice}>{formatPrice(l.priceCents)}</Text>
                      <StatusPill status={l.statusLabel} />
                    </View>
                  </TouchableOpacity>
                  <View style={styles.cardSave}>
                    <SaveListingButton compact initialSaved={savedIds.has(l.id)} listingId={l.id} />
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', color: '#111111' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#111111' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchBarFlex: { flex: 1 },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: { backgroundColor: '#111111', borderColor: '#111111' },
  filterBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#3B4E8A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  resultsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 },
  clearText: { fontSize: 13, color: '#111111', textDecorationLine: 'underline' },
  clearBtn: {
    marginTop: 4,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: { fontSize: 14, fontWeight: '600', color: '#111111' },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  chip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: { backgroundColor: '#111111', borderColor: '#111111' },
  chipRight: { marginLeft: 'auto' },
  chipText: { fontSize: 13, color: '#111111' },
  chipTextActive: { color: '#FFFFFF' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111111' },
  seeMap: { fontSize: 13, color: '#111111' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridItem: { width: '47%' },
  newListingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#111111',
  },
  newListingText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  errorText: { color: '#B00020', fontSize: 13, marginVertical: 8 },
  listingPhoto: { height: 112, backgroundColor: '#EDEDED', borderRadius: 10 },
  listingPhotoEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4F3F0' },
  cardSave: { position: 'absolute', top: 6, right: 6 },
  listingName: { fontSize: 14, fontWeight: '500', marginTop: 6, color: '#111111' },
  listingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  listingPrice: { fontSize: 14, fontWeight: '600', color: '#111111' },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#F7F7F7',
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
    padding: 24,
  },
  emptyTitle: { color: '#111111', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  emptyDescription: { color: '#5C5C5C', fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
