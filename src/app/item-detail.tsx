import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  View,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Text } from '../components/Typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import { goBack } from '../lib/navigation';
import { walkingDirectionsUrl } from '../lib/pickup-spots';
import { supabase } from '../lib/supabase';
import type { Status } from '../lib/listing-display';
import Avatar from '../components/Avatar';
import ListingPhotoGallery from '../components/ListingPhotoGallery';
import ReportSheet from '../components/ReportSheet';
import MakeOfferSheet from '../components/MakeOfferSheet';
import { fetchListingActivity, openOfferOn } from '../lib/offers';
import { useOffers } from '../providers/OffersProvider';
import ContactSellerSheet, { type PickupSpot, type SellerContact } from '../components/ContactSellerSheet';
import { useGuestSignIn } from '../components/GuestPreviewBanner';
import SaveListingButton from '../components/SaveListingButton';
import { type ListingStatusValue, setListingStatus, statusToLabel } from '../lib/manage-listing';
import { formatPostedAgo, listingIconName } from '../lib/listing-display';
import { formatPaymentSummary } from '../lib/payment-methods';
import { isPreviewId, PREVIEW_LISTINGS, PREVIEW_YOU, previewListing, previewPostedAt, previewSeller, UI_FIXTURES } from '../lib/preview-data';
import { getAvatarUrl } from '../lib/profile';
import { listingShareMessage, rememberSharedListing } from '../lib/share-listing';
import { Button } from '../components/ui';
import StatusPill from '../components/StatusPill';
import { useAccessibility } from '../providers/AccessibilityProvider';
import { useAuth } from '../providers/AuthProvider';
import { type Colors, space, typography } from '../theme';
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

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

/** "No offers yet · 4 saves", "1 offer · 1 save". */
function activityLabel({ offers, saves }: { offers: number; saves: number }) {
  const offerText = offers === 0 ? 'No offers yet' : `${offers} ${offers === 1 ? 'offer' : 'offers'}`;
  return `${offerText} · ${saves} ${saves === 1 ? 'save' : 'saves'}`;
}

function formatPrice(cents: number) {
  if (cents === 0) return 'Free';
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

export default function ItemDetailScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { isGuest, isLoading, user } = useAuth();
  const { signIn } = useGuestSignIn();
  // Sample listings (guest preview) use ids starting with "preview-".
  const listingId = id ?? PREVIEW_LISTINGS[0].id;

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.root, styles.centered]}>
        <ActivityIndicator color={colors.text} size="large" />
      </SafeAreaView>
    );
  }

  // A shared link opened while signed out: sign in first, then the listing opens.
  if (!user && !isPreviewId(listingId)) {
    if (!isGuest) {
      rememberSharedListing(listingId);
      return <Redirect href="/sign-in" />;
    }
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.liveNav}>
          <TouchableOpacity accessibilityLabel="Back" accessibilityRole="button" style={styles.circleBtn} onPress={() => goBack('/(tabs)')}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={[styles.centered, styles.missing]}>
          <Ionicons color={colors.textSecondary} name="lock-closed-outline" size={32} />
          <Text accessibilityRole="header" style={styles.missingTitle}>Sign in to see this listing</Text>
          <Text style={styles.missingText}>
            Someone shared a real listing with you. You're previewing Selli with sample items, so sign in to open it.
          </Text>
          <Button
            onPress={() => {
              rememberSharedListing(listingId);
              void signIn();
            }}
            style={styles.missingButton}
          >
            Sign in
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return <LiveListingDetail id={listingId} />;
}

function LiveListingDetail({ id }: { id: string }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { user } = useAuth();
  const { announce } = useAccessibility();
  const { promptSignIn } = useGuestSignIn();
  const [listing, setListing] = useState<ListingDetailRow | null>(null);
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [sellerName, setSellerName] = useState<string | null>(null);
  const [sellerAvatarUrl, setSellerAvatarUrl] = useState<string | null>(null);
  const [sellerContact, setSellerContact] = useState<Omit<SellerContact, 'name' | 'avatarUrl'>>({
    contactEmail: null,
    contactPhone: null,
    paymentMethods: [],
    venmoUsername: null,
  });
  const [pickup, setPickup] = useState<PickupSpot | null>(null);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isOfferOpen, setIsOfferOpen] = useState(false);
  const [activity, setActivity] = useState<{ offers: number; saves: number } | null>(null);
  const { offers: myOffers } = useOffers();
  const [statusSaving, setStatusSaving] = useState<ListingStatusValue | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setError(null);

      const sample = previewListing(id);
      if (sample) {
        const seller = previewSeller(sample.sellerId);
        const postedAt = previewPostedAt(sample);
        setListing({
          id: sample.id,
          user_id: sample.sellerId,
          shop_id: null,
          pickup_location_id: null,
          name: sample.name,
          description: sample.description,
          price_cents: sample.priceCents,
          condition: sample.condition,
          status: sample.status,
          created_at: postedAt,
          published_at: postedAt,
          listing_images: [],
          listing_tags: sample.tags.map((name) => ({ tags: { name } })),
        });
        setPhotoUrls(sample.photos ?? []);
        setSellerName(seller?.name ?? null);
        setSellerContact({
          contactEmail: null,
          contactPhone: null,
          paymentMethods: seller?.paymentMethods ?? [],
          venmoUsername: seller?.venmoUsername ?? null,
        });
        setPickup(seller ? { ...seller.pickup, name: seller.pickup.label } : null);
        setIsLoading(false);
        return;
      }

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
        // No row (deleted or unpublished) or a malformed id from a link: show "no longer available".
        setError(queryError && queryError.code !== '22P02' ? queryError.message : null);
        setIsLoading(false);
        return;
      }
      const row = data as unknown as ListingDetailRow;
      setListing(row);
      void fetchListingActivity(supabase, row.id).then((counts) => {
        if (!cancelled) setActivity(counts);
      });

      const paths = [...(row.listing_images ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((i) => i.storage_path);

      const [signedRes, profileRes, legacyRes] = await Promise.all([
        paths.length > 0
          ? supabase.storage.from('marketplace-media').createSignedUrls(paths, 3600)
          : Promise.resolve({ data: [] as { path: string | null; signedUrl: string }[] }),
        // "*" so optional contact columns are read when present.
        supabase.from('profiles').select('*').eq('id', row.user_id).maybeSingle(),
        // Older listings got their pickup spot from a shop.
        row.shop_id && !row.pickup_location_id
          ? supabase.from('shops').select('pickup_location_id').eq('id', row.shop_id).maybeSingle()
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
      const seller = profileRes.data;
      setSellerContact({
        contactEmail: seller?.contact_email ?? null,
        contactPhone: seller?.contact_phone ?? null,
        paymentMethods: seller?.payment_methods ?? [],
        venmoUsername: seller?.venmo_username ?? null,
      });
      setIsLoading(false);

      // Private pickup spots stay hidden (RLS).
      const pickupId = row.pickup_location_id ?? legacyRes.data?.pickup_location_id ?? null;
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

  function requestStatus(next: ListingStatusValue) {
    if (!listing || listing.status === next || statusSaving) return;
    if (next !== 'sold') {
      void changeStatus(next);
      return;
    }
    // Sold hides the Contact button for buyers, so check first.
    Alert.alert(
      'Mark as sold?',
      'Buyers will see this item has sold and won\'t be able to contact you about it. You can change it back later.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Mark as sold', onPress: () => void changeStatus('sold') },
      ],
    );
  }

  async function changeStatus(next: ListingStatusValue) {
    if (!listing || listing.status === next || statusSaving) return;
    const previous = listing.status;
    setListing({ ...listing, status: next });
    setStatusSaving(next);
    try {
      // Sample listings change on screen only.
      if (!isPreviewId(listing.id)) await setListingStatus(supabase, listing.id, next);
      announce(`Marked as ${statusToLabel(next).toLowerCase()}`);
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
          <TouchableOpacity accessibilityLabel="Back" accessibilityRole="button" style={styles.circleBtn} onPress={() => goBack('/(tabs)')}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={[styles.centered, styles.missing]}>
          {isLoading ? (
            <ActivityIndicator color={colors.text} size="large" />
          ) : error ? (
            <Text style={styles.description}>{error}</Text>
          ) : (
            <>
              <Ionicons color={colors.textSecondary} name="pricetag-outline" size={32} />
              <Text accessibilityRole="header" style={styles.missingTitle}>This listing is no longer available</Text>
              <Text style={styles.missingText}>The seller may have taken it down. There's plenty more on Browse.</Text>
              <Button onPress={() => router.replace('/(tabs)')} style={styles.missingButton}>
                Browse listings
              </Button>
            </>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const isPreview = isPreviewId(listing.id);
  const isOwner = isPreview ? listing.user_id === PREVIEW_YOU : user?.id === listing.user_id;
  const tags = (listing.listing_tags ?? [])
    .map((t) => t.tags?.name)
    .filter((n): n is string => Boolean(n));

  const sellerLabel = sellerName ?? 'Seller';
  const sellerFirstName = sellerLabel.split(' ')[0];
  const posted = formatPostedAgo(listing.published_at ?? listing.created_at);
  const conditionLabel = CONDITION_LABEL[listing.condition] ?? listing.condition;
  const payment = formatPaymentSummary(sellerContact.paymentMethods, sellerContact.venmoUsername);
  const openEdit = isPreview
    ? () => promptSignIn('edit your listings')
    : () => router.push({ pathname: '/add-listing', params: { id: listing.id } });

  const myOffer = isPreview ? null : openOfferOn(myOffers, listing.id, user?.id);
  const offerable = listing.status === 'available';

  const pickupHasCoords = pickup?.latitude != null && pickup?.longitude != null;

  async function openDirections() {
    if (!pickup || pickup.latitude == null || pickup.longitude == null) return;
    try {
      await Linking.openURL(walkingDirectionsUrl({ latitude: pickup.latitude, longitude: pickup.longitude }));
    } catch {
      Alert.alert('Could not open Maps', 'Please try again.');
    }
  }

  async function shareListing() {
    if (!listing) return;
    if (isPreviewId(listing.id)) {
      promptSignIn('share listings');
      return;
    }
    const url = Linking.createURL('item-detail', { queryParams: { id: listing.id } });
    const message = listingShareMessage(
      { name: listing.name, priceCents: listing.price_cents, status: listing.status, pickupName: pickup?.name ?? null },
      url,
    );
    try {
      await Share.share({ message, title: listing.name });
    } catch {
      Alert.alert('Could not open sharing', 'Please try again.');
    }
  }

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
          tags={tags}
          title={listing.name}
          urls={photoUrls}
        />

        <View style={styles.body}>
          <View style={styles.header}>
            {/* Price sits opposite the title, lined up with its first line; long titles wrap. */}
            <View style={styles.titleRow}>
              <Text accessibilityRole="header" style={styles.itemName}>{listing.name}</Text>
              <Text style={styles.price}>{formatPrice(listing.price_cents)}</Text>
            </View>
            {/* Status only when it isn't Available, and only for the owner: buyers get the notice below. */}
            {listing.status !== 'available' && isOwner ? (
              <StatusPill size="large" status={STATUS_LABEL[listing.status] ?? 'Available'} />
            ) : null}
            <View style={styles.priceRow}>
              {posted ? <Text style={styles.meta}>{posted}</Text> : null}
              {posted && activity ? <Text style={styles.meta}>·</Text> : null}
              {activity ? (
                isOwner && activity.offers > 0 ? (
                  <TouchableOpacity
                    accessibilityHint="Opens the offers on your listings"
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => router.push({ pathname: '/offers', params: { tab: 'selling' } })}
                  >
                    <Text style={[styles.meta, styles.metaLink]}>{activityLabel(activity)}</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.meta}>{activityLabel(activity)}</Text>
                )
              ) : null}
            </View>
          </View>

          {!isOwner && listing.status !== 'available' ? (
            <View style={[styles.notice, listing.status === 'sold' ? styles.noticeSold : styles.noticeReserved]}>
              <Ionicons
                color={listing.status === 'sold' ? colors.textSecondary : colors.warning}
                name={listing.status === 'sold' ? 'checkmark-done-outline' : 'time-outline'}
                size={18}
              />
              <Text style={[styles.noticeText, listing.status === 'reserved' && styles.noticeTextReserved]}>
                {listing.status === 'sold'
                  ? 'This item has sold. Save similar items from Browse so you catch the next one.'
                  : `${sellerFirstName} is holding this for another buyer. Save it in case it comes back.`}
              </Text>
            </View>
          ) : null}

          {listing.description ? (
            <Text style={styles.description}>{listing.description}</Text>
          ) : null}

          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>Details</Text>
            <View>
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
            {pickupHasCoords ? (
              <TouchableOpacity
                accessibilityHint={`Opens walking directions to ${pickup!.name} in Maps`}
                accessibilityRole="button"
                hitSlop={6}
                onPress={() => void openDirections()}
                style={styles.directionsBtn}
              >
                <Ionicons color={colors.link} name="walk-outline" size={17} />
                <Text style={styles.directionsText}>Walking directions</Text>
                <Ionicons color={colors.link} name="arrow-forward" size={15} />
              </TouchableOpacity>
            ) : null}
          </View>

          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>{isOwner ? 'You’re the seller' : 'Seller'}</Text>
            {/* A small social profile: tap through to the seller's storefront. */}
            <TouchableOpacity
              accessibilityHint={isOwner ? 'Shows how buyers see your seller page' : `Shows ${sellerFirstName}'s other listings`}
              accessibilityLabel={`${sellerLabel}${payment ? `, accepts ${payment}` : ''}`}
              accessibilityRole="button"
              activeOpacity={0.7}
              onPress={() => router.push({ pathname: '/seller', params: { id: listing.user_id } })}
              style={styles.sellerCard}
            >
              <Avatar name={sellerLabel} size={52} uri={sellerAvatarUrl} />
              <View style={styles.sellerInfo}>
                <Text style={styles.sellerName}>{sellerLabel}</Text>
                <Text numberOfLines={1} style={styles.sellerSub}>
                  {isOwner ? 'View your seller page' : `See all of ${sellerFirstName}'s listings`}
                </Text>
                <View style={styles.paymentLine}>
                  <Ionicons color={colors.textSecondary} name="wallet-outline" size={14} />
                  <Text numberOfLines={1} style={styles.paymentText}>
                    {payment ? `Accepts ${payment}` : 'Payment: ask when you reach out'}
                  </Text>
                </View>
              </View>
              <Ionicons color={colors.textMuted} name="chevron-forward" size={18} />
            </TouchableOpacity>
          </View>

          {!isOwner ? (
            <TouchableOpacity
              accessibilityHint="Tell the Selli team this listing breaks the community norms"
              accessibilityRole="button"
              onPress={() => (isPreview ? promptSignIn('report listings') : setIsReportOpen(true))}
              style={styles.reportBtn}
            >
              <Ionicons color={colors.textSecondary} name="flag-outline" size={16} />
              <Text style={styles.reportText}>Report this listing</Text>
            </TouchableOpacity>
          ) : null}

        </View>
      </ScrollView>

      {/* Outside the ScrollView so Back and Save stay visible while scrolling. */}
      <SafeAreaView style={styles.photoNav} edges={['top']} pointerEvents="box-none">
        <TouchableOpacity
          accessibilityLabel="Back"
          accessibilityRole="button"
          onPress={() => goBack('/(tabs)')}
          style={[styles.circleBtn, styles.floatingBtn]}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.navActions}>
          <TouchableOpacity
            accessibilityHint="Opens the share sheet with a link to this listing"
            accessibilityLabel="Share"
            accessibilityRole="button"
            onPress={() => void shareListing()}
            style={[styles.circleBtn, styles.floatingBtn]}
          >
            <Ionicons name="share-outline" size={19} color={colors.text} />
          </TouchableOpacity>
          {isOwner ? null : <SaveListingButton listingId={listing.id} />}
        </View>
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
                    onPress={() => requestStatus(value)}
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
              <Ionicons name="create-outline" size={18} color={colors.text} />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.ctaRow}>
            <TouchableOpacity
              accessibilityHint="Shows how to reach the seller"
              accessibilityRole="button"
              accessibilityState={{ disabled: listing.status === 'sold' }}
              disabled={listing.status === 'sold'}
              style={[styles.ctaBtnSecondary, listing.status === 'sold' && styles.ctaBtnDisabled]}
              onPress={() => (isPreview && !UI_FIXTURES ? promptSignIn('contact sellers') : setIsContactOpen(true))}
            >
              <Text style={[styles.ctaBtnSecondaryText, listing.status === 'sold' && styles.ctaBtnDisabledText]}>
                Contact seller
              </Text>
            </TouchableOpacity>
            {myOffer ? (
              <TouchableOpacity
                accessibilityHint="Opens your offer on this item"
                accessibilityRole="button"
                style={styles.ctaBtnPrimary}
                onPress={() => router.push({ pathname: '/offer', params: { id: myOffer.id } })}
              >
                <Text style={styles.ctaBtnPrimaryText}>View your offer</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                accessibilityHint={offerable ? 'Send the seller the price you want to pay' : undefined}
                accessibilityRole="button"
                accessibilityState={{ disabled: !offerable }}
                disabled={!offerable}
                style={[styles.ctaBtnPrimary, !offerable && styles.ctaBtnDisabled]}
                onPress={() => (isPreview && !UI_FIXTURES ? promptSignIn('make offers') : setIsOfferOpen(true))}
              >
                <Text style={[styles.ctaBtnPrimaryText, !offerable && styles.ctaBtnDisabledText]}>
                  {listing.status === 'sold' ? 'Sold' : listing.status === 'reserved' ? 'On hold' : 'Make an offer'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      <MakeOfferSheet
        listing={{ id: listing.id, name: listing.name, price_cents: listing.price_cents }}
        onClose={() => setIsOfferOpen(false)}
        photoUrl={photoUrls[0] ?? null}
        tags={(listing.listing_tags ?? []).map((t) => t.tags?.name).filter((n): n is string => Boolean(n))}
        sellerFirstName={sellerFirstName}
        visible={isOfferOpen}
      />
      <ReportSheet
        onClose={() => setIsReportOpen(false)}
        subject={{ listingId: listing.id, userId: listing.user_id }}
        subjectLabel="this listing"
        visible={isReportOpen}
      />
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
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.detailRow, !last && styles.detailRowDivider]}>
      <Ionicons color={colors.textSecondary} name={icon} size={18} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text numberOfLines={2} style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  reportBtn: { alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: 6, minHeight: 44 },
  reportText: { ...typography.caption, color: colors.textSecondary, textDecorationLine: 'underline' },
  directionsBtn: { alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: 6, minHeight: 40, marginTop: 4 },
  directionsText: { ...typography.bodyStrong, color: colors.link, fontSize: 14 },
  liveNav: { paddingHorizontal: 16, paddingTop: 8 },
  navActions: { flexDirection: 'row', gap: 8 },
  missing: { gap: 10 },
  missingTitle: { color: colors.text, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  missingText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, maxWidth: 300, textAlign: 'center' },
  missingButton: { alignSelf: 'stretch', marginTop: 8 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  ownerControls: { flexDirection: 'row', gap: 10 },
  statusRow: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 12,
    overflow: 'hidden',
  },
  statusOption: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  statusOptionActive: { backgroundColor: colors.primary },
  statusOptionText: { fontSize: 14, fontWeight: '500', color: colors.textBody },
  statusOptionTextActive: { color: colors.onPrimary, fontWeight: '600' },
  editBtn: {
    minHeight: 50,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editBtnText: { fontSize: 15, fontWeight: '600', color: colors.text },
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingBottom: 120 },
  header: { gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  metaLink: { color: colors.link, textDecorationLine: 'underline' },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  meta: { ...typography.caption, color: colors.textSecondary },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, borderRadius: 12, padding: 12 },
  noticeSold: { backgroundColor: colors.surfaceMuted },
  noticeReserved: { backgroundColor: colors.warningSurface },
  noticeText: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.textBody },
  noticeTextReserved: { color: colors.warning },
  section: { gap: 4, marginTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 16 },
  sectionTitle: { ...typography.eyebrow, color: colors.textSecondary, marginBottom: 4 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 10 },
  detailRowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  detailLabel: { ...typography.body, width: 92, color: colors.textSecondary },
  detailValue: { ...typography.bodyStrong, flex: 1, color: colors.text, textAlign: 'right' },
  sellerCard: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 6 },
  sellerInfo: { flex: 1, gap: 2 },
  sellerName: { ...typography.bodyStrong, fontSize: 16, fontWeight: '700', color: colors.text },
  sellerSub: { ...typography.caption, color: colors.textSecondary },
  paymentLine: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  paymentText: { ...typography.caption, flex: 1, fontSize: 12, color: colors.textSecondary },
  ctaBtnDisabled: { backgroundColor: colors.surfaceStrong },
  ctaBtnDisabledText: { color: colors.textMuted },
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
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingBtn: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  body: { padding: space.screen, paddingTop: 18, gap: 12 },
  itemName: { flex: 1, fontSize: 24, fontWeight: '700', letterSpacing: -0.5, color: colors.text, lineHeight: 30 },
  // Line height matches the title's so the price lines up with its first line.
  price: { ...typography.priceLarge, color: colors.text, lineHeight: 30 },
  description: { ...typography.body, color: colors.textBody },
  cta: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  ctaRow: { flexDirection: 'row', gap: 10 },
  ctaBtnSecondary: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  ctaBtnSecondaryText: { fontSize: 16, fontWeight: '700', color: colors.text },
  ctaBtnPrimary: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnPrimaryText: { fontSize: 16, fontWeight: '700', color: colors.onPrimary },
});
