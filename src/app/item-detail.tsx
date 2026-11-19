import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { goBack } from '../lib/navigation';
import { supabase } from '../lib/supabase';
import type { Status } from '../mock-data';
import { ITEMS, SHOPS } from '../mock-data';
import Avatar from '../components/Avatar';
import ContactSellerSheet, { type PickupSpot, type SellerContact } from '../components/ContactSellerSheet';
import SaveListingButton from '../components/SaveListingButton';
import { type ListingStatusValue, setListingStatus } from '../lib/manage-listing';
import { getAvatarUrl } from '../lib/profile';
import StatusPill from '../components/StatusPill';
import { useAuth } from '../providers/AuthProvider';

const STATUS_LABEL: Record<string, Status> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
};

const CONDITION_LABEL: Record<string, string> = {
  new: 'New',
  like_new: 'Like new',
  good: 'Good',
  fair: 'Fair',
};

type ListingDetailRow = {
  id: string;
  user_id: string;
  shop_id: string | null;
  pickup_location_id: string | null;
  name: string;
  description: string;
  price_cents: number;
  condition: string;
  status: string;
  listing_images: { storage_path: string; position: number }[] | null;
  listing_tags: { tags: { name: string } | null }[] | null;
};

function formatPrice(cents: number) {
  if (cents === 0) return 'Free';
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // A real listing id loads live data; no id keeps the guest sample preview.
  if (id) return <LiveListingDetail id={id} />;
  return <MockItemDetail />;
}

function LiveListingDetail({ id }: { id: string }) {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const [listing, setListing] = useState<ListingDetailRow | null>(null);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [sellerName, setSellerName] = useState<string | null>(null);
  const [sellerAvatarUrl, setSellerAvatarUrl] = useState<string | null>(null);
  const [shopName, setShopName] = useState<string | null>(null);
  const [sellerContact, setSellerContact] = useState<Omit<SellerContact, 'name' | 'avatarUrl'>>({
    contactEmail: null,
    paymentMethods: [],
    venmoUsername: null,
  });
  const [pickup, setPickup] = useState<PickupSpot | null>(null);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState<ListingStatusValue | null>(null);
  const [activePhoto, setActivePhoto] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setError(null);
      const { data, error: queryError } = await supabase
        .from('listings')
        .select(
          'id, user_id, shop_id, pickup_location_id, name, description, price_cents, condition, status, listing_images(storage_path, position), listing_tags(tags(name))',
        )
        .eq('id', id)
        .maybeSingle();
      if (cancelled) return;
      if (queryError || !data) {
        setListing(null);
        setError(queryError?.message ?? 'This listing could not be found.');
        setIsLoading(false);
        return;
      }
      const row = data as unknown as ListingDetailRow;
      setListing(row);
      setActivePhoto(0);

      const paths = [...(row.listing_images ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((i) => i.storage_path);

      const [signedRes, profileRes, shopRes] = await Promise.all([
        paths.length > 0
          ? supabase.storage.from('marketplace-media').createSignedUrls(paths, 3600)
          : Promise.resolve({ data: [] as { path: string | null; signedUrl: string }[] }),
        // "*" so optional contact columns are read when present.
        supabase.from('profiles').select('*').eq('id', row.user_id).maybeSingle(),
        row.shop_id
          ? supabase.from('shops').select('name, pickup_location_id').eq('id', row.shop_id).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      if (cancelled) return;

      const urlByPath = new Map<string, string>();
      (signedRes.data ?? []).forEach((s) => {
        if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
      });
      setPhotoUrls(paths.map((p) => urlByPath.get(p)).filter((u): u is string => Boolean(u)));
      setSellerName(profileRes.data?.display_name ?? null);
      const avatarPath = profileRes.data?.avatar_path;
      if (avatarPath) {
        void getAvatarUrl(avatarPath).then((url) => {
          if (!cancelled) setSellerAvatarUrl(url);
        });
      }
      setShopName(shopRes.data?.name ?? null);
      const seller = profileRes.data;
      setSellerContact({
        contactEmail: seller?.contact_email ?? null,
        paymentMethods: seller?.payment_methods ?? [],
        venmoUsername: seller?.venmo_username ?? null,
      });
      setIsLoading(false);

      // The listing's own pickup spot, or else its shop's. Hidden spots stay hidden (RLS).
      const pickupId = row.pickup_location_id ?? shopRes.data?.pickup_location_id ?? null;
      if (pickupId) {
        const { data: spot } = await supabase
          .from('pickup_locations')
          .select('label, address, instructions, latitude, longitude')
          .eq('id', pickupId)
          .maybeSingle();
        if (!cancelled && spot) {
          setPickup({
            name: spot.label,
            address: spot.address,
            instructions: spot.instructions,
            latitude: spot.latitude,
            longitude: spot.longitude,
          });
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]));

  async function changeStatus(next: ListingStatusValue) {
    if (!listing || listing.status === next || statusSaving) return;
    const previous = listing.status;
    setListing({ ...listing, status: next });
    setStatusSaving(next);
    try {
      await setListingStatus(supabase, listing.id, next);
    } catch (e) {
      setListing((current) => (current ? { ...current, status: previous } : current));
      Alert.alert('Could not update status', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setStatusSaving(null);
    }
  }

  if (!listing) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.liveNav}>
          <TouchableOpacity style={styles.circleBtn} onPress={() => goBack('/(tabs)')} accessibilityLabel="Go back">
            <Ionicons name="chevron-back" size={20} color="#111111" />
          </TouchableOpacity>
        </View>
        <View style={styles.centered}>
          {isLoading ? (
            <ActivityIndicator color="#111111" size="large" />
          ) : (
            <Text style={styles.description}>{error ?? 'This listing could not be found.'}</Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = user?.id === listing.user_id;
  const tags = (listing.listing_tags ?? [])
    .map((t) => t.tags?.name)
    .filter((n): n is string => Boolean(n));

  return (
    <View style={styles.root}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.photoArea}>
          {photoUrls.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) =>
                setActivePhoto(Math.round(e.nativeEvent.contentOffset.x / width))
              }
              style={StyleSheet.absoluteFill}
            >
              {photoUrls.map((url) => (
                <Image key={url} source={{ uri: url }} style={{ width, height: 330 }} resizeMode="cover" />
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.photoLabel}>No photos</Text>
          )}
          {photoUrls.length > 1 ? (
            <View style={styles.dotRow}>
              {photoUrls.map((url, i) => (
                <View key={url} style={[styles.dot, i === activePhoto && styles.dotActive]} />
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.itemName}>{listing.name}</Text>
            <StatusPill status={STATUS_LABEL[listing.status] ?? 'Available'} />
          </View>

          <Text style={styles.price}>{formatPrice(listing.price_cents)}</Text>

          <View style={styles.tagsRow}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>Condition: {CONDITION_LABEL[listing.condition] ?? listing.condition}</Text>
            </View>
            {tags.map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={styles.tagText}>{t}</Text>
              </View>
            ))}
          </View>

          {listing.description ? (
            <Text style={styles.description}>{listing.description}</Text>
          ) : null}

          <View style={styles.shopRow}>
            <Avatar name={sellerName ?? 'Seller'} size={44} uri={sellerAvatarUrl} />
            <View style={styles.shopInfo}>
              <Text style={styles.shopName}>{sellerName ?? 'Seller'}</Text>
              {shopName ? <Text style={styles.shopSeller}>{shopName}</Text> : null}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Outside the ScrollView so Back and Save stay visible while scrolling. */}
      <SafeAreaView style={styles.photoNav} edges={['top']} pointerEvents="box-none">
        <TouchableOpacity
          accessibilityLabel="Go back"
          accessibilityRole="button"
          onPress={() => goBack('/(tabs)')}
          style={[styles.circleBtn, styles.floatingBtn]}
        >
          <Ionicons name="chevron-back" size={20} color="#111111" />
        </TouchableOpacity>
        {isOwner ? null : <SaveListingButton listingId={listing.id} />}
      </SafeAreaView>

      <View style={styles.cta}>
        {isOwner ? (
          <View style={styles.ownerControls}>
            <View accessibilityRole="radiogroup" accessibilityLabel="Listing status" style={styles.statusRow}>
              {(['available', 'reserved', 'sold'] as const).map((value) => {
                const active = listing.status === value;
                return (
                  <TouchableOpacity
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active, busy: statusSaving === value }}
                    onPress={() => void changeStatus(value)}
                    style={[styles.statusOption, active && styles.statusOptionActive]}
                  >
                    <Text style={[styles.statusOptionText, active && styles.statusOptionTextActive]}>
                      {STATUS_LABEL[value]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/add-listing', params: { id: listing.id } })}
              style={styles.editBtn}
            >
              <Ionicons name="create-outline" size={18} color="#111111" />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.ctaRow}>
            <TouchableOpacity
              accessibilityHint="Shows how to reach the seller, pay, and pick up"
              accessibilityRole="button"
              style={styles.ctaBtnPrimary}
              onPress={() => setIsContactOpen(true)}
            >
              <Text style={styles.ctaBtnPrimaryText}>Contact seller</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <ContactSellerSheet
        listingName={listing.name}
        onClose={() => setIsContactOpen(false)}
        pickup={pickup}
        seller={{ name: sellerName ?? 'Seller', avatarUrl: sellerAvatarUrl, ...sellerContact }}
        visible={isContactOpen}
      />
    </View>
  );
}

function MockItemDetail() {
  const item = ITEMS[0];
  const shop = item.shopId ? SHOPS.find((s) => s.id === item.shopId) : undefined;

  return (
    <View style={styles.root}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Photo area */}
        <View style={styles.photoArea}>
          <SafeAreaView style={styles.photoNav} edges={['top']}>
            <TouchableOpacity style={styles.circleBtn} onPress={() => goBack('/(tabs)')}>
              <Ionicons name="chevron-back" size={20} color="#111111" />
            </TouchableOpacity>
            <View style={styles.photoActions}>
              <TouchableOpacity style={styles.circleBtn}>
                <Ionicons name="share-outline" size={20} color="#111111" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.circleBtn}>
                <Ionicons name="bookmark-outline" size={20} color="#111111" />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
          <Text style={styles.photoLabel}>Item photos (swipe)</Text>
          <View style={styles.dotRow}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
        </View>

        {/* Body */}
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.itemName}>{item.name}</Text>
            <StatusPill status={item.status} />
          </View>

          <Text style={styles.price}>${item.price}</Text>

          <View style={styles.tagsRow}>
            <View style={styles.tag}><Text style={styles.tagText}>Condition: {item.condition}</Text></View>
            {item.tags.map((t) => (
              <View key={t} style={styles.tag}><Text style={styles.tagText}>{t}</Text></View>
            ))}
          </View>

          <Text style={styles.description}>{item.description}</Text>

          <Text style={styles.socialProof}>
            {item.cartCount} people have this in their cart · {item.bookmarkCount} saved
          </Text>

          {shop && (
            <TouchableOpacity style={styles.shopRow} onPress={() => router.push('/shop')}>
              <View style={styles.shopAvatar} />
              <View style={styles.shopInfo}>
                <Text style={styles.shopName}>{shop.name}</Text>
                <Text style={styles.shopSeller}>{shop.sellerName}</Text>
              </View>
              <Text style={styles.viewShop}>View shop</Text>
            </TouchableOpacity>
          )}

          {shop && (
            <View style={styles.pickupRow}>
              <Ionicons name="location-outline" size={20} color="#111111" />
              <View>
                <Text style={styles.pickupTitle}>Pickup at {shop.pickupSpot}</Text>
                <Text style={styles.pickupSub}>{shop.pickupInstructions}</Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* CTA */}
      <View style={styles.cta}>
        <View style={styles.ctaRow}>
          <TouchableOpacity style={styles.ctaBtnPrimary}>
            <Text style={styles.ctaBtnPrimaryText}>Add to cart</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.ctaBtnSecondary}>
            <Text style={styles.ctaBtnSecondaryText}>Contact seller</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  liveNav: { paddingHorizontal: 16, paddingTop: 8 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  ownerControls: { flexDirection: 'row', gap: 10 },
  statusRow: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 12,
    overflow: 'hidden',
  },
  statusOption: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' },
  statusOptionActive: { backgroundColor: '#111111' },
  statusOptionText: { fontSize: 14, fontWeight: '500', color: '#3D3D3D' },
  statusOptionTextActive: { color: '#FFFFFF', fontWeight: '600' },
  editBtn: {
    height: 50,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editBtnText: { fontSize: 15, fontWeight: '600', color: '#111111' },
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { paddingBottom: 100 },
  photoArea: {
    height: 330,
    backgroundColor: '#EDEDED',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  photoNav: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: { flexDirection: 'row', gap: 8 },
  floatingBtn: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  photoLabel: { fontSize: 13, color: '#5C5C5C', marginBottom: 20 },
  dotRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#A8A8A8' },
  dotActive: { backgroundColor: '#111111' },
  body: { padding: 20, gap: 12 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  itemName: { flex: 1, fontSize: 22, fontWeight: '700', color: '#111111' },
  price: { fontSize: 22, fontWeight: '600', color: '#111111' },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: '#F2F2F2', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  tagText: { fontSize: 12, color: '#111111' },
  description: { fontSize: 14, lineHeight: 21, color: '#3D3D3D' },
  shopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
  },
  shopAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#EDEDED' },
  shopInfo: { flex: 1 },
  shopName: { fontSize: 14, fontWeight: '600', color: '#111111' },
  shopSeller: { fontSize: 12, color: '#5C5C5C' },
  viewShop: { fontSize: 13, fontWeight: '500', color: '#111111' },
  pickupRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  pickupTitle: { fontSize: 14, fontWeight: '500', color: '#111111' },
  pickupSub: { fontSize: 13, color: '#5C5C5C', marginTop: 2 },
  socialProof: { fontSize: 13, color: '#5C5C5C' },
  cta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
  },
  ctaRow: { flexDirection: 'row', gap: 10 },
  ctaBtnPrimary: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnPrimaryText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  ctaBtnSecondary: {
    height: 50,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnSecondaryText: { fontSize: 16, color: '#111111' },
});
