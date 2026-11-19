import { useCallback, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import CollectionsStrip from '../../components/CollectionsStrip';
import { supabase } from '../../lib/supabase';
import type { Status } from '../../mock-data';
import { ITEMS, CART_ITEM_IDS, BOOKMARKED_ITEM_IDS, SELLERS } from '../../mock-data';
import SelliHeader from '../../components/SelliHeader';
import StatusPill from '../../components/StatusPill';
import GuestPreviewBanner from '../../components/GuestPreviewBanner';
import { useAuth } from '../../providers/AuthProvider';

type MyListing = {
  id: string;
  name: string;
  priceCents: number;
  status: Status;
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
  listing_images: { storage_path: string; position: number }[] | null;
};

function formatPrice(cents: number) {
  if (cents === 0) return 'Free';
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export default function MyItemsScreen() {
  const { isGuest, user } = useAuth();
  const [myListings, setMyListings] = useState<MyListing[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadListings = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setLoadError(null);
    const { data, error } = await supabase
      .from('listings')
      .select('id, name, price_cents, status, listing_images(storage_path, position)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error || !data) {
      setLoadError(error?.message ?? 'Could not load your listings.');
      setIsLoading(false);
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

    setMyListings(
      rows.map((l, i) => ({
        id: l.id,
        name: l.name,
        priceCents: l.price_cents,
        status: STATUS_LABEL[l.status] ?? 'Available',
        imageUrl: firstPaths[i] ? urlByPath.get(firstPaths[i]!) ?? null : null,
      })),
    );
    setIsLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void loadListings();
    }, [loadListings]),
  );

  const cartItems = CART_ITEM_IDS.map((id) => ITEMS.find((i) => i.id === id)).filter(Boolean) as typeof ITEMS;
  const bookmarkedItems = BOOKMARKED_ITEM_IDS.map((id) => ITEMS.find((i) => i.id === id)).filter(Boolean) as typeof ITEMS;

  const renderRow = (item: (typeof ITEMS)[number], rightSlot: React.ReactNode) => {
    const pickup = SELLERS.find((s) => s.id === item.sellerId)?.pickupSpot;
    return (
      <View key={item.id} style={styles.row}>
        <TouchableOpacity style={styles.rowInner} onPress={() => router.push('/item-detail')} activeOpacity={0.8}>
          <View style={styles.thumb} />
          <View style={styles.info}>
            <Text style={styles.itemName}>{item.name}</Text>
            {pickup ? <Text style={styles.sellerNameMock}>Pickup at {pickup}</Text> : null}
            <View style={styles.priceRow}>
              <Text style={styles.price}>${item.price}</Text>
              <StatusPill status={item.status} />
            </View>
          </View>
        </TouchableOpacity>
        {rightSlot}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          user ? (
            <RefreshControl
              refreshing={isRefreshing}
              tintColor="#111111"
              onRefresh={() => {
                setIsRefreshing(true);
                setRefreshKey((key) => key + 1);
                void loadListings().finally(() => setIsRefreshing(false));
              }}
            />
          ) : undefined
        }
      >
        <SelliHeader />
        <GuestPreviewBanner />
        <Text style={styles.title}>My Items</Text>

        {isGuest ? (
          <>
            <Text style={styles.sectionHeader}>In cart ({cartItems.length})</Text>
            <View style={styles.list}>
              {cartItems.map((item) =>
                renderRow(
                  item,
                  <TouchableOpacity accessibilityLabel={`Remove ${item.name} from cart`} accessibilityRole="button" style={styles.iconBtn} hitSlop={8}>
                    <Ionicons name="trash-outline" size={20} color="#5C5C5C" />
                  </TouchableOpacity>,
                )
              )}
            </View>

            <Text style={[styles.sectionHeader, styles.sectionHeaderSpaced]}>Saved ({bookmarkedItems.length})</Text>
            <View style={styles.list}>
              {bookmarkedItems.map((item) =>
                renderRow(
                  item,
                  <TouchableOpacity accessibilityLabel={`Unsave ${item.name}`} accessibilityRole="button" style={styles.iconBtn} hitSlop={8}>
                    <Ionicons name="bookmark" size={20} color="#111111" />
                  </TouchableOpacity>,
                )
              )}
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

            <Text style={styles.sectionHeader}>Your listings ({myListings.length})</Text>
            {isLoading && myListings.length === 0 ? (
              <ActivityIndicator color="#111111" style={{ marginTop: 16 }} />
            ) : null}
            {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}
            {!isLoading && !loadError && myListings.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="bag-outline" size={32} color="#767676" />
                <Text style={styles.emptyTitle}>No listings yet</Text>
                <Text style={styles.emptyDescription}>
                  Tap New listing to post your first item with photos.
                </Text>
              </View>
            ) : null}
            <View style={styles.list}>
              {myListings.map((l) => (
                <View key={l.id} style={styles.row}>
                  <TouchableOpacity
                    style={styles.rowInner}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    onPress={() => router.push({ pathname: '/item-detail', params: { id: l.id } })}
                  >
                    {l.imageUrl ? (
                      <Image source={{ uri: l.imageUrl }} style={styles.thumb} />
                    ) : (
                      <View style={[styles.thumb, styles.thumbEmpty]}>
                        <Ionicons name="image-outline" size={22} color="#767676" />
                      </View>
                    )}
                    <View style={styles.info}>
                      <Text style={styles.itemName}>{l.name}</Text>
                      <View style={styles.priceRow}>
                        <Text style={styles.price}>{formatPrice(l.priceCents)}</Text>
                        <StatusPill status={l.status} />
                      </View>
                    </View>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <View style={styles.collectionsSection}>
              <CollectionsStrip refreshKey={refreshKey} title="Saved & collections" />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 4 },
  title: { fontSize: 28, fontWeight: '700', color: '#111111', marginBottom: 12 },
  sectionHeader: { fontSize: 17, fontWeight: '600', color: '#111111', marginBottom: 4 },
  sectionHeaderSpaced: { marginTop: 20 },
  list: { flexDirection: 'column' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  rowInner: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  thumb: { width: 72, height: 72, borderRadius: 10, backgroundColor: '#EDEDED' },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  collectionsSection: { marginTop: 28 },
  info: { flex: 1, gap: 2 },
  itemName: { fontSize: 15, fontWeight: '600', color: '#111111' },
  sellerNameMock: { fontSize: 13, color: '#5C5C5C' },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  price: { fontSize: 14, fontWeight: '600', color: '#111111' },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  newListingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#111111',
    marginBottom: 16,
  },
  newListingText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  errorText: { color: '#B00020', fontSize: 13, marginVertical: 8 },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#F7F7F7',
    borderRadius: 12,
    gap: 8,
    padding: 24,
  },
  emptyTitle: { color: '#111111', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  emptyDescription: { color: '#5C5C5C', fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
