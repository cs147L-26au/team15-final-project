import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { goBack } from '../lib/navigation';
import { supabase } from '../lib/supabase';
import type { Status } from '../mock-data';
import { ITEMS, SHOPS } from '../mock-data';
import Avatar from '../components/Avatar';
import ListingPhotoGallery from '../components/ListingPhotoGallery';
import ContactSellerSheet, { type PickupSpot, type SellerContact } from '../components/ContactSellerSheet';
import SaveListingButton from '../components/SaveListingButton';
import { type ListingStatusValue, setListingStatus } from '../lib/manage-listing';
import { formatPostedAgo, listingIconName } from '../lib/listing-display';
import { formatPaymentSummary } from '../lib/payment-methods';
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
  created_at: string;
  published_at: string | null;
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
          'id, user_id, shop_id, pickup_location_id, name, description, price_cents, condition, status, created_at, published_at, listing_images(storage_path, position), listing_tags(tags(name))',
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

  const sellerLabel = sellerName ?? 'Seller';
  const sellerFirstName = sellerLabel.split(' ')[0];
  const posted = formatPostedAgo(listing.published_at ?? listing.created_at);
  const conditionLabel = CONDITION_LABEL[listing.condition] ?? listing.condition;
  const payment = formatPaymentSummary(sellerContact.paymentMethods, sellerContact.venmoUsername);
  const openEdit = () => router.push({ pathname: '/add-listing', params: { id: listing.id } });
  const openShop = listing.shop_id && shopName
    ? () => router.push({ pathname: '/shops/[id]', params: { id: listing.shop_id! } })
    : undefined;

  return (
    <View style={styles.root}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <ListingPhotoGallery
          emptyAction={isOwner ? { label: 'Add photos', onPress: openEdit } : undefined}
          emptyHint={
            isOwner
              ? 'Listings with photos get more interest from buyers.'
              : `Ask ${sellerFirstName} for a photo when you reach out.`
          }
          iconName={listingIconName(tags)}
          urls={photoUrls}
        />

        <View style={styles.body}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.itemName}>{listing.name}</Text>
            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatPrice(listing.price_cents)}</Text>
              <StatusPill size="large" status={STATUS_LABEL[listing.status] ?? 'Available'} />
            </View>
            {posted ? <Text style={styles.meta}>{posted}</Text> : null}
          </View>

          {!isOwner && listing.status !== 'available' ? (
            <View style={[styles.notice, listing.status === 'sold' ? styles.noticeSold : styles.noticeReserved]}>
              <Ionicons
                color={listing.status === 'sold' ? '#4D4D4D' : '#7A4F00'}
                name={listing.status === 'sold' ? 'checkmark-done-outline' : 'time-outline'}
                size={18}
              />
              <Text style={[styles.noticeText, listing.status === 'reserved' && styles.noticeTextReserved]}>
                {listing.status === 'sold'
                  ? 'This item has sold. Save similar items from Browse so you catch the next one.'
                  : `${sellerFirstName} is holding this for someone. You can still ask to be next in line.`}
              </Text>
            </View>
          ) : null}

          {listing.description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About this item</Text>
              <Text style={styles.description}>{listing.description}</Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Details</Text>
            <View style={styles.detailsCard}>
              <DetailRow icon="sparkles-outline" label="Condition" value={conditionLabel} />
              {tags.length > 0 || isOwner ? (
                <DetailRow
                  icon="pricetags-outline"
                  label="Category"
                  value={tags.length > 0 ? tags.join(', ') : 'None yet. Add one so buyers find it'}
                />
              ) : null}
              <DetailRow
                icon="location-outline"
                label="Pickup"
                last
                value={pickup ? pickup.name : 'Arrange with the seller'}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{isOwner ? 'You’re the seller' : 'Seller'}</Text>
            <TouchableOpacity
              accessibilityHint={openShop ? `Opens ${shopName}` : undefined}
              accessibilityRole={openShop ? 'button' : undefined}
              activeOpacity={openShop ? 0.7 : 1}
              disabled={!openShop}
              onPress={openShop}
              style={styles.sellerCard}
            >
              <Avatar name={sellerLabel} size={48} uri={sellerAvatarUrl} />
              <View style={styles.sellerInfo}>
                <Text style={styles.sellerName}>{sellerLabel}</Text>
                <Text numberOfLines={1} style={styles.sellerSub}>
                  {shopName ? `Sells at ${shopName}` : 'Stanford student'}
                </Text>
                <View style={styles.paymentLine}>
                  <Ionicons color="#5C5C5C" name="wallet-outline" size={14} />
                  <Text numberOfLines={1} style={styles.paymentText}>
                    {payment ? `Accepts ${payment}` : 'Payment: ask when you reach out'}
                  </Text>
                </View>
              </View>
              {openShop ? <Ionicons color="#8A8A8A" name="chevron-forward" size={18} /> : null}
            </TouchableOpacity>
          </View>

          {!isOwner ? (
            <View style={styles.safety}>
              <Ionicons color="#5C5C5C" name="shield-checkmark-outline" size={16} />
              <Text style={styles.safetyText}>Meet in a public spot on campus and inspect the item before paying.</Text>
            </View>
          ) : null}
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
              onPress={openEdit}
              style={styles.editBtn}
            >
              <Ionicons name="create-outline" size={18} color="#111111" />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.ctaRow}>
            <View style={styles.ctaPrice}>
              <Text style={styles.ctaPriceValue}>{formatPrice(listing.price_cents)}</Text>
              <Text style={styles.ctaPriceLabel}>{conditionLabel}</Text>
            </View>
            <TouchableOpacity
              accessibilityHint="Shows how to reach the seller, pay, and pick up"
              accessibilityRole="button"
              accessibilityState={{ disabled: listing.status === 'sold' }}
              disabled={listing.status === 'sold'}
              style={[styles.ctaBtnPrimary, listing.status === 'sold' && styles.ctaBtnDisabled]}
              onPress={() => setIsContactOpen(true)}
            >
              <Text style={[styles.ctaBtnPrimaryText, listing.status === 'sold' && styles.ctaBtnDisabledText]}>
                {listing.status === 'sold' ? 'Sold' : 'Contact seller'}
              </Text>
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

function DetailRow({
  icon,
  label,
  value,
  last = false,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.detailRow, !last && styles.detailRowDivider]}>
      <Ionicons color="#5C5C5C" name={icon} size={18} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text numberOfLines={2} style={styles.detailValue}>{value}</Text>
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
  content: { paddingBottom: 120 },
  header: { gap: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  meta: { fontSize: 13, color: '#767676' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 12, padding: 12 },
  noticeSold: { backgroundColor: '#F2F2F2' },
  noticeReserved: { backgroundColor: '#FFF6E5' },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 18, color: '#3D3D3D' },
  noticeTextReserved: { color: '#5C3D00' },
  section: { gap: 8, marginTop: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111111' },
  detailsCard: { borderWidth: 1, borderColor: '#E6E6E6', borderRadius: 12, paddingHorizontal: 14 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  detailRowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#DDDDDD' },
  detailLabel: { width: 82, fontSize: 14, color: '#5C5C5C' },
  detailValue: { flex: 1, fontSize: 14, fontWeight: '500', color: '#111111', textAlign: 'right' },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E6E6E6',
    borderRadius: 12,
  },
  sellerInfo: { flex: 1, gap: 2 },
  sellerName: { fontSize: 15, fontWeight: '600', color: '#111111' },
  sellerSub: { fontSize: 13, color: '#5C5C5C' },
  paymentLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  paymentText: { flex: 1, fontSize: 12, color: '#5C5C5C' },
  safety: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  safetyText: { flex: 1, fontSize: 12, lineHeight: 17, color: '#5C5C5C' },
  ctaPrice: { justifyContent: 'center', minWidth: 72 },
  ctaPriceValue: { fontSize: 18, fontWeight: '700', color: '#111111' },
  ctaPriceLabel: { fontSize: 12, color: '#5C5C5C' },
  ctaBtnDisabled: { backgroundColor: '#E6E6E6' },
  ctaBtnDisabledText: { color: '#767676' },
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
  itemName: { flexShrink: 1, fontSize: 24, fontWeight: '700', color: '#111111', lineHeight: 30 },
  price: { fontSize: 22, fontWeight: '700', color: '#111111' },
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
