import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { type ComponentProps, useCallback, useState } from 'react';
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import CollectionsStrip from '../../components/CollectionsStrip';
import GuestPreviewBanner from '../../components/GuestPreviewBanner';
import SelliHeader from '../../components/SelliHeader';
import StatusPill from '../../components/StatusPill';
import { Button, ErrorMessage } from '../../components/ui';
import { listingIconName, type Status } from '../../lib/listing-display';
import { previewMyListings } from '../../lib/preview-data';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../providers/AuthProvider';
import { useProfile } from '../../providers/ProfileProvider';
import { colors, fontSize, radius } from '../../theme';

type MyListing = {
  id: string;
  name: string;
  priceCents: number;
  status: Status;
  tags: string[];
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
  listing_tags: { tags: { name: string } | null }[] | null;
};

function formatPrice(cents: number) {
  if (cents === 0) return 'Free';
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export default function MyItemsScreen() {
  const { isGuest, user } = useAuth();
  const { profile } = useProfile();
  const [myListings, setMyListings] = useState<MyListing[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadListings = useCallback(async () => {
    if (!user) {
      // Guest preview: the same screen, with sample listings.
      if (isGuest) {
        setMyListings(
          previewMyListings().map((l) => ({
            id: l.id,
            name: l.name,
            priceCents: l.priceCents,
            status: STATUS_LABEL[l.status],
            tags: l.tags,
            imageUrl: null,
          })),
        );
      }
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    const { data, error } = await supabase
      .from('listings')
      .select('id, name, price_cents, status, listing_images(storage_path, position), listing_tags(tags(name))')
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
        tags: (l.listing_tags ?? []).map((t) => t.tags?.name).filter((n): n is string => Boolean(n)),
        imageUrl: firstPaths[i] ? urlByPath.get(firstPaths[i]!) ?? null : null,
      })),
    );
    setIsLoading(false);
  }, [user, isGuest]);

  useFocusEffect(
    useCallback(() => {
      void loadListings();
    }, [loadListings]),
  );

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
              tintColor={colors.text}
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
        <Text accessibilityRole="header" style={styles.title}>My items</Text>

        <Button icon="add-circle-outline" onPress={() => router.push('/add-listing')} style={styles.newListing}>
          New listing
        </Button>

        {/* Buyers contact sellers by email; without one, every listing here is a dead end for them. */}
        {user && profile && !profile.contact_email?.trim() && myListings.some((l) => l.status !== 'Sold') ? (
          <View accessibilityRole="alert" style={styles.nudge}>
            <View style={styles.nudgeRow}>
              <Ionicons color="#7A4F00" name="mail-unread-outline" size={20} />
              <View style={styles.nudgeText}>
                <Text style={styles.nudgeTitle}>Buyers can't reach you yet</Text>
                <Text style={styles.nudgeBody}>
                  Add a contact email so buyers can ask about your listings. It shows only to signed-in students.
                </Text>
              </View>
            </View>
            <Button onPress={() => router.push('/edit-profile')} variant="secondary">
              Add contact email
            </Button>
          </View>
        ) : null}

        <Text accessibilityRole="header" style={styles.sectionTitle}>Your listings ({myListings.length})</Text>
        {isLoading && myListings.length === 0 ? <ActivityIndicator color={colors.text} style={styles.loader} /> : null}
        {loadError ? <ErrorMessage message={loadError} /> : null}
        {!isLoading && !loadError && myListings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="bag-outline" size={32} color={colors.textSecondary} />
            <Text style={styles.emptyTitle}>No listings yet</Text>
            <Text style={styles.emptyDescription}>Tap New listing to post your first item with photos.</Text>
          </View>
        ) : null}
        <View>
          {myListings.map((l) => (
            <TouchableOpacity
              key={l.id}
              accessibilityLabel={`${l.name}, ${formatPrice(l.priceCents)}, ${l.status}`}
              accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => router.push({ pathname: '/item-detail', params: { id: l.id } })}
              style={styles.row}
            >
              {l.imageUrl ? (
                <Image source={{ uri: l.imageUrl }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbEmpty]}>
                  <Ionicons
                    color={colors.textMuted}
                    name={listingIconName(l.tags) as ComponentProps<typeof Ionicons>['name']}
                    size={24}
                  />
                </View>
              )}
              <View style={styles.info}>
                <Text numberOfLines={1} style={styles.itemName}>{l.name}</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>{formatPrice(l.priceCents)}</Text>
                  <StatusPill status={l.status} />
                </View>
              </View>
              <Ionicons color={colors.textMuted} name="chevron-forward" size={18} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.collectionsSection}>
          <CollectionsStrip refreshKey={refreshKey} title="Saved and collections" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  nudge: { backgroundColor: '#FFF3DC', borderRadius: radius.md, gap: 12, padding: 14 },
  nudgeRow: { flexDirection: 'row', gap: 10 },
  nudgeText: { flex: 1, gap: 2 },
  nudgeTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
  nudgeBody: { color: '#4D3200', fontSize: fontSize.caption, lineHeight: 19 },
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 12 },
  title: { fontSize: fontSize.largeTitle, fontWeight: '700', color: colors.text },
  newListing: { marginBottom: 4 },
  sectionTitle: { fontSize: fontSize.title, fontWeight: '600', color: colors.text },
  loader: { marginTop: 16 },
  row: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  thumb: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: '#EDEDED' },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4F3F0' },
  collectionsSection: { marginTop: 16 },
  info: { flex: 1, gap: 4 },
  itemName: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  price: { fontSize: fontSize.callout, fontWeight: '600', color: colors.text },
  emptyState: {
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    gap: 8,
    padding: 24,
  },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  emptyDescription: { color: colors.textSecondary, fontSize: fontSize.caption, lineHeight: 20, textAlign: 'center' },
});
