import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  View,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Text, TextInput } from '../components/Typography';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { goBack } from '../lib/navigation';
import {
  LISTING_MEDIA_BUCKET,
  MAX_LISTING_PHOTOS,
  deleteListing,
  formatPriceInput,
  labelToStatus,
  listingFormSnapshot as formSnapshot,
  photoOrderChanged,
  removeListingFiles,
  resolveTagIds,
  statusToLabel,
  replaceListingImages,
  replaceListingTags,
  parsePriceCents,
  validateListingFields,
  type ListingFormValues as FormValues,
} from '../lib/manage-listing';

import { Button, ErrorMessage } from '../components/ui';
import PickupLocationPicker from '../components/PickupLocationPicker';
import type { PickupSelection } from '../lib/maptiler';
import { preparePhoto, readPreparedPhoto, removePreparedPhoto, type PreparedPhoto } from '../lib/photo-upload';
import { createPickupSpot, fetchMyPickupSpots, type PickupLocationRow } from '../lib/pickup-spots';
import { PREVIEW_TAGS } from '../lib/preview-data';
import { MAX_TAG_LENGTH, cleanTagName, createTag, findTagName } from '../lib/tags';
import GuestPreviewBanner, { useGuestSignIn } from '../components/GuestPreviewBanner';
import { supabase } from '../lib/supabase';
import { useAccessibility, useSheetAnimation } from '../providers/AccessibilityProvider';
import { useAuth } from '../providers/AuthProvider';
import { useProfile } from '../providers/ProfileProvider';
import { hasContactMethod } from '../lib/contact-seller';
import { successFeedback } from '../lib/haptics';
import { KeyboardDoneBar } from "../components/KeyboardDoneBar";
import { type Colors } from '../theme';
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;
const AVAILABILITY = ['Available', 'Reserved', 'Sold'] as const;

// Display label -> value stored in the database check constraints.
const CONDITION_DB: Record<string, string> = {
  New: 'new',
  'Like new': 'like_new',
  Good: 'good',
  Fair: 'fair',
};

const CONDITION_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(CONDITION_DB).map(([label, value]) => [value, label]),
);

const MEDIA_BUCKET = LISTING_MEDIA_BUCKET;
const MAX_PHOTOS = MAX_LISTING_PHOTOS;

type TagOption = { id: string; name: string };
/** A photo already on the listing (has a storage path) or one picked in this session. */
type FormPhoto = { uri: string; path?: string; prepared?: PreparedPhoto };
type EditableListingRow = {
  user_id: string;
  pickup_location_id: string | null;
  name: string;
  description: string;
  price_cents: number;
  condition: string;
  status: string;
  listing_images: { storage_path: string; position: number }[] | null;
  listing_tags: { tag_id: string; tags: { name: string } | null }[] | null;
};

const EMPTY_FORM: FormValues = {
  name: '',
  price: '',
  description: '',
  selectedTags: [],
  condition: 'Like new',
  availability: 'Available',
  pickupKey: null,
  photos: [],
};

type ListingFields = {
  pickup_location_id: string | null;
  name: string;
  description: string;
  price_cents: number;
  condition: string;
  status: string;
};

function PickupOption({
  title,
  subtitle,
  selected,
  badge,
  onPress,
}: {
  title: string;
  subtitle: string;
  selected: boolean;
  badge?: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <TouchableOpacity
      accessibilityLabel={`${title}, ${subtitle}`}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.pickupRow, selected && styles.pickupSelected]}
    >
      <Ionicons name="location-outline" size={20} color={colors.textSecondary} />
      <View style={styles.pickupInfo}>
        <View style={styles.pickupTitleRow}>
          <Text numberOfLines={1} style={styles.pickupTitle}>{title}</Text>
          {badge ? <Text style={styles.pickupBadge}>{badge}</Text> : null}
        </View>
        <Text numberOfLines={1} style={styles.pickupSub}>{subtitle}</Text>
      </View>
      {selected ? <Ionicons name="checkmark" size={18} color={colors.text} /> : null}
    </TouchableOpacity>
  );
}

function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : (e as { message?: string })?.message;
}

const KEYBOARD_DONE_ID = 'listing-keyboard-done';

/** New listing, or editing an existing one when opened with `?id=`. */
export default function AddListingScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  const { profile, saveProfileDetails } = useProfile();
  const { promptSignIn } = useGuestSignIn();
  const { id: editParam } = useLocalSearchParams<{ id?: string }>();
  const editId = typeof editParam === 'string' && editParam ? editParam : null;
  const isEditing = editId !== null;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [condition, setCondition] = useState<string>('Like new');
  const [availability, setAvailability] = useState<string>('Available');
  const [photos, setPhotos] = useState<FormPhoto[]>([]);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  // A saved pickup spot, or a new one picked in this session (saved on submit).
  const [pickupId, setPickupId] = useState<string | null>(null);
  const [newPickup, setNewPickup] = useState<PickupSelection | null>(null);
  const [pickupOptions, setPickupOptions] = useState<PickupLocationRow[]>([]);
  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const sheetAnimation = useSheetAnimation();
  const { announce } = useAccessibility();
  const pickupKey = newPickup ? `new:${newPickup.id}` : pickupId;
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [allowLeave, setAllowLeave] = useState(false);
  // What the listing looked like when editing started (null until loaded).
  const [original, setOriginal] = useState<{ tagIds: string[]; photoPaths: string[] } | null>(null);
  const [baseline, setBaseline] = useState(() => formSnapshot(EMPTY_FORM));

  const snapshot = formSnapshot({
    name, price, description, selectedTags, condition, availability, pickupKey, photos,
  });
  const hasChanges = snapshot !== baseline;
  const isBusy = isSaving || isDeleting;

  const disablePrevention = usePreventRemove(!allowLeave && (hasChanges || isBusy), ({ repeat }) => {
    if (isBusy) {
      Alert.alert('Please wait', isDeleting ? 'Your listing is being deleted.' : 'Your listing is being saved.');
      return;
    }
    Alert.alert(
      isEditing ? 'Discard your changes?' : 'Discard this listing?',
      isEditing ? 'Your edits will not be saved.' : 'What you entered and the photos you picked will be removed.',
      [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => { setAllowLeave(true); repeat(); } },
      ],
    );
  });

  // Clean up photos prepared on this device when the screen closes.
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((p) => removePreparedPhoto(p.prepared ?? null)), []);

  // Editing: load the listing and fill in the form.
  useEffect(() => {
    if (!editId || !user) return;
    let cancelled = false;
    async function loadListing() {
      const { data, error: loadError } = await supabase
        .from('listings')
        .select(
          'user_id, pickup_location_id, name, description, price_cents, condition, status, listing_images(storage_path, position), listing_tags(tag_id, tags(name))',
        )
        .eq('id', editId!)
        .maybeSingle();
      if (cancelled) return;
      const row = data as unknown as EditableListingRow | null;
      if (loadError || !row) {
        setError(loadError ? `Could not load this listing: ${loadError.message}` : 'This listing no longer exists.');
        return;
      }
      if (row.user_id !== user!.id) {
        setError('You can only edit your own listings.');
        return;
      }
      const paths = [...(row.listing_images ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((i) => i.storage_path);
      const signed = paths.length > 0
        ? (await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths, 3600)).data ?? []
        : [];
      if (cancelled) return;
      const urlByPath = new Map(signed.map((s) => [s.path, s.signedUrl]));
      const loaded: FormValues & { photos: FormPhoto[] } = {
        name: row.name,
        price: formatPriceInput(row.price_cents),
        description: row.description,
        selectedTags: (row.listing_tags ?? []).map((t) => t.tags?.name).filter((n): n is string => Boolean(n)),
        condition: CONDITION_LABEL[row.condition] ?? 'Good',
        availability: statusToLabel(row.status),
        pickupKey: row.pickup_location_id,
        photos: paths.map((path) => ({ path, uri: urlByPath.get(path) ?? '' })),
      };
      setName(loaded.name);
      setPrice(loaded.price);
      setDescription(loaded.description);
      setSelectedTags(loaded.selectedTags);
      setCondition(loaded.condition);
      setAvailability(loaded.availability);
      setPickupId(row.pickup_location_id);
      setPhotos(loaded.photos);
      setBaseline(formSnapshot(loaded));
      setOriginal({ tagIds: (row.listing_tags ?? []).map((t) => t.tag_id), photoPaths: paths });
    }
    void loadListing();
    return () => {
      cancelled = true;
    };
  }, [editId, user]);

  // Live data for signed-in users; guests keep the local sample options.
  const [dbTags, setDbTags] = useState<TagOption[]>([]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function loadOptions() {
      const [tagsRes, spots] = await Promise.all([
        supabase.from('tags').select('id, name').order('name'),
        fetchMyPickupSpots(supabase, user!.id).catch(() => null),
      ]);
      if (cancelled) return;
      if (tagsRes.data) setDbTags(tagsRes.data);
      if (spots) {
        setPickupOptions(spots);
        // New listing: start from the spot you used last, without counting it as an edit.
        if (!editId && spots[0]) {
          const defaultId = spots[0].id;
          setPickupId((current) => current ?? defaultId);
          setBaseline((current) =>
            current === formSnapshot(EMPTY_FORM) ? formSnapshot({ ...EMPTY_FORM, pickupKey: defaultId }) : current,
          );
        }
      }
      if (tagsRes.error || !spots) {
        setError('Could not load tags or pickup spots. Check your connection and reopen this form.');
      }
    }
    void loadOptions();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Tags a guest typed in; they only live on this screen.
  const [previewTags, setPreviewTags] = useState<string[]>([]);
  const tagNames = user ? dbTags.map((t) => t.name) : [...PREVIEW_TAGS, ...previewTags];

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );

  // Field errors show as soon as they're knowable, not only after Post.
  const [nameTouched, setNameTouched] = useState(false);
  const nameError = nameTouched && !name.trim() ? 'Add a name so buyers know what this is.' : null;
  const priceError =
    // A trailing "." is a price still being typed, not a mistake.
    price.trim() && !price.trim().endsWith('.') && parsePriceCents(price) === null ? 'Enter a price like 12 or 12.50, or leave it blank if free.' : null;

  // "+ New" is always the last chip, so sellers can add as many tags as they need.
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagText, setNewTagText] = useState('');
  const [isCreatingTag, setIsCreatingTag] = useState(false);

  function closeNewTag() {
    setIsAddingTag(false);
    setNewTagText('');
  }

  async function addNewTag() {
    const name = cleanTagName(newTagText);
    if (!name) {
      closeNewTag();
      return;
    }
    const select = (tag: string) =>
      setSelectedTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]));

    // Reuse a tag that already exists in any capitalization.
    const existing = findTagName(tagNames, name);
    if (existing) {
      select(existing);
      closeNewTag();
      return;
    }
    if (!user) {
      setPreviewTags((prev) => [...prev, name]);
      select(name);
      closeNewTag();
      return;
    }

    setIsCreatingTag(true);
    setError(null);
    try {
      const tag = await createTag(supabase, name);
      setDbTags((prev) => (prev.some((t) => t.id === tag.id) ? prev : [...prev, tag]));
      select(tag.name);
      closeNewTag();
    } catch {
      setError('Could not add that tag. Check your connection and try again.');
    } finally {
      setIsCreatingTag(false);
    }
  }

  async function addPhotos(source: 'camera' | 'library') {
    if (isProcessingPhoto || isBusy) return;
    setError(null);
    if (photos.length >= MAX_PHOTOS) {
      setError(`You can add up to ${MAX_PHOTOS} photos.`);
      return;
    }
    setIsProcessingPhoto(true);
    try {
      let result: ImagePicker.ImagePickerResult;
      if (source === 'camera') {
        let perm = await ImagePicker.getCameraPermissionsAsync();
        if (!perm.granted && perm.canAskAgain) perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setError(
            perm.canAskAgain
              ? 'Camera access was not allowed. You can choose photos from your library instead.'
              : 'Camera access is off. Allow it in Settings, or choose photos from your library instead.',
          );
          return;
        }
        result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1, exif: false });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: true,
          selectionLimit: MAX_PHOTOS - photos.length,
          quality: 1,
          exif: false,
        });
      }
      if (result.canceled) return;
      // Normalize each image to a bounded JPEG (handles HEIC and large camera photos).
      const prepared: PreparedPhoto[] = [];
      for (const asset of result.assets.slice(0, MAX_PHOTOS - photos.length)) {
        prepared.push(await preparePhoto(asset));
      }
      setPhotos((prev) => [...prev, ...prepared.map((photo) => ({ uri: photo.uri, prepared: photo }))]);
      if (prepared.length > 0) announce(prepared.length === 1 ? 'Photo added' : `${prepared.length} photos added`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not add that photo. Try again.');
    } finally {
      setIsProcessingPhoto(false);
    }
  }

  const removePhoto = (index: number) => {
    removePreparedPhoto(photos[index]?.prepared ?? null);
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    announce('Photo removed');
  };

  /** Storage paths for every photo in order, uploading the ones picked in this session. */
  async function uploadNewPhotos(listingId: string, uploaded: string[]) {
    const paths: string[] = [];
    for (let i = 0; i < photos.length; i++) {
      const photo = photos[i];
      if (photo.path) {
        paths.push(photo.path);
        continue;
      }
      const path = `${user!.id}/listings/${listingId}/${Date.now()}-${i}.jpg`;
      const body = await readPreparedPhoto(photo.prepared!);
      const { error: uploadError } = await supabase.storage
        .from(MEDIA_BUCKET)
        .upload(path, body, { contentType: 'image/jpeg', upsert: false });
      if (uploadError) throw uploadError;
      uploaded.push(path);
      paths.push(path);
    }
    return paths;
  }

  function leave(navigate: () => void) {
    disablePrevention();
    setAllowLeave(true);
    navigate();
  }

  /**
   * Buyers reach sellers by email or phone, so a listing posted without either
   * leaves buyers with no way to get in touch. Before posting, offer the account
   * email or a trip to Edit profile. Returns true when posting can go on.
   */
  function ensureContactMethod(): Promise<boolean> {
    // Profile not loaded (offline or still loading): don't block posting on it.
    if (!profile || hasContactMethod(profile)) return Promise.resolve(true);
    const accountEmail = user?.email ?? null;

    return new Promise((resolve) => {
      const useAccountEmail = async () => {
        try {
          await saveProfileDetails({
            displayName: profile.display_name,
            contactEmail: accountEmail,
            paymentMethods: profile.payment_methods,
            venmoUsername: profile.venmo_username,
          });
          resolve(true);
        } catch {
          setError('Could not save your contact email. Add one in Edit profile, then post again.');
          resolve(false);
        }
      };
      const openProfile = () => {
        router.push('/edit-profile');
        resolve(false);
      };

      Alert.alert(
        'How should buyers reach you?',
        accountEmail
          ? `Buyers contact sellers by email or phone. Selli can show ${accountEmail} on your listings, or you can add a different email or a phone number.`
          : 'Buyers contact sellers by email or phone. Add one in your profile before posting.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          ...(accountEmail ? [{ text: `Use ${accountEmail}`, onPress: () => void useAccountEmail() }] : []),
          { text: accountEmail ? 'Add email or phone' : 'Edit profile', onPress: openProfile },
        ],
        { cancelable: true, onDismiss: () => resolve(false) },
      );
    });
  }

  async function submit() {
    setError(null);
    if (!user) {
      promptSignIn(isEditing ? 'save listings' : 'post listings');
      return;
    }
    setNameTouched(true);
    const checked = validateListingFields({ name, price, description });
    if ('error' in checked) {
      setError(checked.error);
      return;
    }
    const fields: ListingFields = {
      pickup_location_id: pickupId,
      name: checked.value.name,
      description: checked.value.description,
      price_cents: checked.value.priceCents,
      condition: CONDITION_DB[condition],
      status: isEditing ? labelToStatus(availability) : 'available',
    };
    if (!isEditing && !(await ensureContactMethod())) return;

    const { tagIds, complete } = resolveTagIds(selectedTags, dbTags);
    if (!complete) {
      // Tags haven't loaded (or failed to); saving now would drop the listing's tags.
      setError('Tags are still loading. Check your connection, then try again.');
      return;
    }

    setIsSaving(true);
    try {
      if (newPickup) {
        // Saved once, then selected, so a retry after a later failure doesn't duplicate it.
        const spot = await createPickupSpot(supabase, user.id, newPickup);
        setPickupOptions((current) => [spot, ...current]);
        setPickupId(spot.id);
        setNewPickup(null);
        fields.pickup_location_id = spot.id;
      } else if (pickupId) {
        // Spots from older drafts may be private; buyers need to see the one on a listing.
        const chosen = pickupOptions.find((o) => o.id === pickupId);
        if (chosen && !chosen.is_public) {
          await supabase.from('pickup_locations').update({ is_public: true }).eq('id', chosen.id);
        }
      }
      if (editId) await saveChanges(editId, fields, tagIds);
      else await createListing(fields, tagIds);
    } catch (e) {
      const message = errorMessage(e);
      setError(message ? `Could not save the pickup spot: ${message}` : 'Could not save the pickup spot. Try again.');
    } finally {
      setIsSaving(false);
    }
  }

  async function createListing(fields: ListingFields, tagIds: string[]) {
    let listingId: string | null = null;
    const uploadedPaths: string[] = [];
    try {
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .insert({
          ...fields,
          user_id: user!.id,
          published_at: new Date().toISOString(),
        })
        .select('id')
        .single();
      if (listingError) throw listingError;
      listingId = listing.id;

      if (tagIds.length > 0) {
        const { error: tagError } = await supabase
          .from('listing_tags')
          .insert(tagIds.map((tag_id) => ({ listing_id: listing.id, tag_id })));
        if (tagError) throw tagError;
      }

      const paths = await uploadNewPhotos(listing.id, uploadedPaths);
      if (paths.length > 0) {
        const { error: imageError } = await supabase
          .from('listing_images')
          .insert(paths.map((storage_path, position) => ({ listing_id: listing.id, storage_path, position })));
        if (imageError) throw imageError;
      }

      const postedId = listing.id;
      successFeedback();
      leave(() => router.dismissTo('/(tabs)/profile'));
      Alert.alert('Listing posted', `"${fields.name}" is now live on Browse.`, [
        { text: 'View listing', onPress: () => router.push({ pathname: '/item-detail', params: { id: postedId } }) },
        { text: 'Done', style: 'cancel' },
      ]);
    } catch (e) {
      // Roll back so a failed post never leaves a half-created listing behind.
      await removeListingFiles(supabase, uploadedPaths);
      if (listingId) {
        await supabase.from('listings').delete().eq('id', listingId);
      }
      const message = errorMessage(e);
      setError(message ? `Could not post listing: ${message}` : 'Could not post listing. Try again.');
    }
  }

  async function saveChanges(listingId: string, fields: ListingFields, tagIds: string[]) {
    if (!original) return;
    const uploadedPaths: string[] = [];
    try {
      const { error: updateError } = await supabase.from('listings').update(fields).eq('id', listingId);
      if (updateError) throw updateError;
      await replaceListingTags(supabase, listingId, original.tagIds, tagIds);
      // Remember what's saved so a retry after a later failure doesn't re-add tags.
      setOriginal((current) => (current ? { ...current, tagIds } : current));

      const paths = await uploadNewPhotos(listingId, uploadedPaths);
      if (photoOrderChanged(original.photoPaths, paths)) {
        await replaceListingImages(supabase, listingId, original.photoPaths, paths);
        await removeListingFiles(supabase, original.photoPaths.filter((path) => !paths.includes(path)));
      }

      successFeedback();
      announce('Changes saved');
      leave(() => goBack({ pathname: '/item-detail', params: { id: listingId } }));
    } catch (e) {
      await removeListingFiles(supabase, uploadedPaths);
      const message = errorMessage(e);
      setError(message ? `Could not save changes: ${message}` : 'Could not save changes. Try again.');
    }
  }

  function confirmDelete() {
    if (!editId || !original || isBusy) return;
    Alert.alert(
      'Delete this listing?',
      "It will be removed from Browse and from anyone's saved items. This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void runDelete(editId, original.photoPaths) },
      ],
    );
  }

  async function runDelete(listingId: string, photoPaths: string[]) {
    setError(null);
    setIsDeleting(true);
    try {
      await deleteListing(supabase, listingId, photoPaths);
      announce('Listing deleted');
      leave(() => router.dismissTo('/(tabs)/profile'));
    } catch (e) {
      const message = errorMessage(e);
      setError(message ? `Could not delete listing: ${message}` : 'Could not delete listing. Try again.');
    } finally {
      setIsDeleting(false);
    }
  }

  const isFormReady = !isEditing || original !== null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <View style={styles.navBar}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => goBack(editId ? { pathname: '/item-detail', params: { id: editId } } : '/(tabs)/profile')}
            style={styles.navAction}
          >
            <Text style={styles.navCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text accessibilityRole="header" style={styles.navTitle}>{isEditing ? 'Edit listing' : 'New listing'}</Text>
          <View style={styles.navAction} />
        </View>

        {isGuest ? <GuestPreviewBanner /> : null}

        {!isFormReady ? (
          error ? null : <ActivityIndicator color={colors.text} size="large" style={styles.formLoader} />
        ) : (
        <>

        {/* Photos */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photosRow}>
          <TouchableOpacity accessibilityRole="button" style={styles.photoBtn} disabled={isProcessingPhoto || isBusy} onPress={() => void addPhotos('camera')}>
            <Ionicons name="camera-outline" size={22} color={colors.textBody} />
            <Text style={styles.photoBtnText}>Take photo</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={styles.photoBtn} disabled={isProcessingPhoto || isBusy} onPress={() => void addPhotos('library')}>
            <Ionicons name="image-outline" size={22} color={colors.textBody} />
            <Text style={styles.photoBtnText}>Library</Text>
          </TouchableOpacity>
          {isProcessingPhoto ? <ActivityIndicator color={colors.text} style={{ width: 84 }} /> : null}
          {photos.map((p, i) => (
            <View key={p.uri + i} style={styles.photoThumb}>
              <Image
                accessibilityLabel={i === 0 ? `Photo 1 of ${photos.length}, cover photo` : `Photo ${i + 1} of ${photos.length}`}
                accessible
                source={{ uri: p.uri }}
                style={styles.photoImage}
              />
              <TouchableOpacity
                accessibilityLabel={`Remove photo ${i + 1}`}
                accessibilityRole="button"
                hitSlop={12}
                onPress={() => removePhoto(i)}
                style={styles.photoRemove}
              >
                <Ionicons name="close" size={14} color={colors.onPrimary} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        {/* Item name */}
        <View style={styles.field}>
          <Text style={styles.label}>Item name  <Text style={styles.labelHint}>required</Text></Text>
          <TextInput
            accessibilityLabel="Item name, required"
            testID="listing-name"
            value={name}
            onChangeText={setName}
            placeholder="What are you listing?"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, nameError ? styles.inputInvalid : null]}
            maxLength={100}
            onBlur={() => setNameTouched(true)}
            returnKeyType="done"
            inputAccessoryViewID={KEYBOARD_DONE_ID}
          />
          {nameError ? (
            <Text accessibilityLiveRegion="polite" style={styles.fieldError}>{nameError}</Text>
          ) : null}
        </View>

        {/* Price */}
        <View style={styles.field}>
          <Text style={styles.label}>Price</Text>
          <TextInput
            accessibilityLabel="Price"
            testID="listing-price"
            value={price}
            onChangeText={setPrice}
            placeholder="$0, or leave blank if free"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, priceError ? styles.inputInvalid : null]}
            keyboardType="decimal-pad"
            inputAccessoryViewID={KEYBOARD_DONE_ID}
          />
          {priceError ? (
            <Text accessibilityLiveRegion="polite" style={styles.fieldError}>{priceError}</Text>
          ) : null}
        </View>

        {/* Tags */}
        <View style={styles.field}>
          <Text style={styles.label}>Tags  <Text style={styles.labelHint}>pick all that apply, or add your own</Text></Text>
          <View style={styles.tagsWrap}>
            {tagNames.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: active }}
                  onPress={() => toggleTag(tag)}
                  style={[styles.tagChip, active && styles.tagChipActive]}
                >
                  <Text style={[styles.tagChipText, active && styles.tagChipTextActive]}>{tag}</Text>
                </TouchableOpacity>
              );
            })}
            {isAddingTag ? (
              <View style={[styles.tagChip, styles.newTagField]}>
                <TextInput
                  accessibilityLabel="New tag name"
                  autoCapitalize="sentences"
                  autoFocus
                  editable={!isCreatingTag}
                  inputAccessoryViewID={KEYBOARD_DONE_ID}
                  maxLength={MAX_TAG_LENGTH}
                  onBlur={() => {
                    if (!cleanTagName(newTagText)) closeNewTag();
                  }}
                  onChangeText={setNewTagText}
                  onSubmitEditing={() => void addNewTag()}
                  placeholder="New tag"
                  placeholderTextColor={colors.textMuted}
                  returnKeyType="done"
                  style={styles.newTagInput}
                  value={newTagText}
                />
                {isCreatingTag ? (
                  <ActivityIndicator color={colors.text} size="small" />
                ) : (
                  <TouchableOpacity
                    accessibilityLabel="Add tag"
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => void addNewTag()}
                  >
                    <Ionicons color={colors.text} name="checkmark" size={18} />
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <TouchableOpacity
                accessibilityHint="Type a tag that isn't in the list"
                accessibilityLabel="New tag"
                accessibilityRole="button"
                onPress={() => setIsAddingTag(true)}
                style={[styles.tagChip, styles.newTagChip]}
              >
                <Ionicons color={colors.text} name="add" size={16} />
                <Text style={styles.tagChipText}>New</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Condition */}
        <View style={styles.field}>
          <Text style={styles.label}>Condition</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Condition" style={styles.chipsRow}>
            {CONDITIONS.map((c) => (
              <TouchableOpacity
                key={c}
                accessibilityRole="radio"
                accessibilityState={{ checked: condition === c }}
                onPress={() => setCondition(c)}
                style={[styles.chip, condition === c && styles.chipActive]}
              >
                <Text style={[styles.chipText, condition === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description */}
        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            accessibilityLabel="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Size, wear, what's included — anything a buyer should know"
            placeholderTextColor={colors.textMuted}
            style={styles.textarea}
            multiline
            numberOfLines={4}
            maxLength={2000}
            inputAccessoryViewID={KEYBOARD_DONE_ID}
          />
        </View>

        {/* Availability */}
        {isEditing ? <View style={styles.field}>
          <Text style={styles.label}>Availability</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Availability" style={styles.availRow}>
            {AVAILABILITY.map((a, i) => (
              <TouchableOpacity
                key={a}
                accessibilityRole="radio"
                accessibilityState={{ checked: availability === a }}
                onPress={() => setAvailability(a)}
                style={[
                  styles.availBtn,
                  i > 0 && styles.availBtnBorder,
                  availability === a && styles.availBtnActive,
                ]}
              >
                <Text style={[styles.availText, availability === a && styles.availTextActive]}>{a}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View> : null}

        {/* Optional pickup spot */}
        <View style={styles.field}>
          <Text style={styles.label}>Pickup spot  <Text style={styles.labelHint}>optional</Text></Text>
          <Text style={styles.fieldHint}>Buyers see it on your listing and on the Map tab. Pick a public place.</Text>
          <PickupOption
            onPress={() => {
              setPickupId(null);
              setNewPickup(null);
            }}
            selected={pickupKey === null}
            subtitle="Agree on a place when a buyer reaches out"
            title="Decide with the buyer"
          />
          {newPickup ? (
            <PickupOption
              badge="New"
              onPress={() => setIsPickingLocation(true)}
              selected
              subtitle={newPickup.address}
              title={newPickup.name}
            />
          ) : null}
          {pickupOptions.map((spot) => (
            <PickupOption
              key={spot.id}
              onPress={() => {
                setNewPickup(null);
                setPickupId(spot.id);
              }}
              selected={pickupKey === spot.id}
              subtitle={spot.address}
              title={spot.label}
            />
          ))}
          <TouchableOpacity
            accessibilityRole="button"
            disabled={isBusy}
            onPress={() => setIsPickingLocation(true)}
            style={styles.addPickupBtn}
          >
            <Ionicons name="add-circle-outline" size={20} color={colors.text} />
            <Text style={styles.addPickupText}>Add a pickup spot</Text>
          </TouchableOpacity>
        </View>

        {isEditing ? (
          <TouchableOpacity
            accessibilityHint="Asks for confirmation before deleting"
            accessibilityRole="button"
            disabled={isBusy}
            onPress={confirmDelete}
            style={styles.deleteBtn}
          >
            {isDeleting ? (
              <ActivityIndicator color={colors.danger} size="small" />
            ) : (
              <>
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
                <Text style={styles.deleteText}>Delete listing</Text>
              </>
            )}
          </TouchableOpacity>
        ) : null}
        </>
        )}
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={styles.footer}>
        {error ? <ErrorMessage message={error} /> : null}
        <Button
          disabled={isBusy || isProcessingPhoto || !isFormReady || (isEditing && !hasChanges)}
          loading={isSaving}
          onPress={() => void submit()}
        >
          {isEditing ? 'Save' : 'Post'}
        </Button>
      </SafeAreaView>
      </KeyboardAvoidingView>

      <KeyboardDoneBar nativeID={KEYBOARD_DONE_ID} />
      <Modal
        animationType={sheetAnimation}
        onRequestClose={() => setIsPickingLocation(false)}
        presentationStyle="pageSheet"
        visible={isPickingLocation}
      >
        {isPickingLocation ? (
          <PickupLocationPicker
            initialSelection={newPickup}
            onCancel={() => setIsPickingLocation(false)}
            onSelect={(selection) => {
              setNewPickup(selection);
              setIsPickingLocation(false);
            }}
          />
        ) : null}
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  inputInvalid: { borderColor: colors.danger },
  fieldError: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 16 },
  footer: {
    backgroundColor: colors.background,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
  },
  fieldHint: { fontSize: 12, color: colors.textSecondary, lineHeight: 17, marginTop: -2 },
  pickupRow: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pickupSelected: { borderColor: colors.primary, borderWidth: 2 },
  pickupInfo: { flex: 1 },
  pickupTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  pickupTitle: { flexShrink: 1, fontSize: 15, fontWeight: '500', color: colors.text },
  pickupBadge: {
    backgroundColor: colors.successSurface,
    borderRadius: 6,
    color: colors.success,
    fontSize: 11,
    fontWeight: '600',
    overflow: 'hidden',
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  pickupSub: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
  addPickupBtn: { alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: 6, minHeight: 44 },
  addPickupText: { fontSize: 15, fontWeight: '600', color: colors.text },
  formLoader: { marginTop: 40 },
  deleteBtn: {
    alignItems: 'center',
    borderColor: colors.dangerBorder,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  deleteText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
  navBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  navAction: { minWidth: 64, minHeight: 44, justifyContent: 'center' },
  navCancel: { fontSize: 15, color: colors.text },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: colors.text },
  photosRow: { flexDirection: 'row', gap: 10 },
  photoBtn: {
    width: 84,
    height: 84,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoBtnText: { fontSize: 12, color: colors.textBody },
  photoThumb: { width: 84, height: 84, borderRadius: 12, backgroundColor: colors.surfaceStrong, overflow: 'hidden' },
  photoImage: { width: 84, height: 84 },
  photoRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '500', color: colors.text },
  labelHint: { fontSize: 12, fontWeight: '400', color: colors.textSecondary },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.text,
  },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagChip: {
    minHeight: 34,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: colors.surfaceMuted,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newTagChip: { backgroundColor: colors.background, borderColor: colors.borderStrong, borderStyle: 'dashed', borderWidth: 1, flexDirection: 'row', gap: 4 },
  newTagField: { flexDirection: 'row', gap: 6, minWidth: 140, paddingRight: 10 },
  newTagInput: { color: colors.text, flexShrink: 1, fontSize: 13, minWidth: 100, paddingVertical: 0 },
  tagChipActive: { backgroundColor: colors.accentSurface, borderColor: colors.accent },
  tagChipText: { fontSize: 13, fontWeight: '500', color: colors.text },
  tagChipTextActive: { color: colors.link, fontWeight: '700' },
  chipsRow: { flexDirection: 'row', gap: 8 },
  chip: {
    minHeight: 36,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.surfaceMuted,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.accentSurface, borderColor: colors.accent },
  chipText: { fontSize: 13, fontWeight: '500', color: colors.text },
  chipTextActive: { color: colors.link, fontWeight: '700' },
  textarea: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 10,
    fontSize: 15,
    color: colors.text,
    textAlignVertical: 'top',
  },
  availRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 12,
    overflow: 'hidden',
  },
  availBtn: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  availBtnBorder: { borderLeftWidth: 1, borderLeftColor: colors.borderStrong },
  availBtnActive: { backgroundColor: colors.primary },
  availText: { fontSize: 14, color: colors.text },
  availTextActive: { color: colors.onPrimary, fontWeight: '500' },
});
