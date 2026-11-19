import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { goBack } from '../lib/navigation';

import { ErrorMessage } from '../components/ui';
import { prepareShopPhoto, readShopPhoto, removePreparedPhoto, type ShopPhoto } from '../lib/shop-photo';
import { supabase } from '../lib/supabase';
import { ITEM_TAGS, SHOPS } from '../mock-data';
import { useAuth } from '../providers/AuthProvider';

const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;
const AVAILABILITY = ['Available', 'Reserved', 'Sold'] as const;

// Display label -> value stored in the database check constraints.
const CONDITION_DB: Record<string, string> = {
  New: 'new',
  'Like new': 'like_new',
  Good: 'good',
  Fair: 'fair',
};

const MEDIA_BUCKET = 'marketplace-media';
const MAX_PHOTOS = 10;

type ShopOption = { id: string; name: string; color: string };
type TagOption = { id: string; name: string };

// Returns price in cents, or null if the text is not a valid price. Blank = free.
function parsePriceCents(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, '');
  if (cleaned === '') return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const cents = Math.round(parseFloat(cleaned) * 100);
  return cents <= 100000000 ? cents : null;
}

export default function AddListingScreen() {
  const { isGuest, user } = useAuth();

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [condition, setCondition] = useState<string>('Like new');
  const [availability, setAvailability] = useState<string>('Available');
  const [photos, setPhotos] = useState<ShopPhoto[]>([]);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Live data for signed-in users; guests keep the local sample options.
  const [dbTags, setDbTags] = useState<TagOption[]>([]);
  const [shopOptions, setShopOptions] = useState<ShopOption[]>(
    SHOPS.map((s) => ({ id: s.id, name: s.name, color: s.theme })),
  );

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function loadOptions() {
      const [tagsRes, shopsRes] = await Promise.all([
        supabase.from('tags').select('id, name').order('name'),
        supabase.from('shops').select('id, name').eq('user_id', user!.id).order('name'),
      ]);
      if (cancelled) return;
      if (tagsRes.data) setDbTags(tagsRes.data);
      if (shopsRes.data) {
        setShopOptions(shopsRes.data.map((s) => ({ id: s.id, name: s.name, color: '#EDEDED' })));
      }
      if (tagsRes.error || shopsRes.error) {
        setError('Could not load tags or shops. Check your connection and reopen this form.');
      }
    }
    void loadOptions();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const tagNames = user ? dbTags.map((t) => t.name) : [...ITEM_TAGS];

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );

  async function addPhotos(source: 'camera' | 'library') {
    if (isProcessingPhoto || isSaving) return;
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
      const prepared: ShopPhoto[] = [];
      for (const asset of result.assets.slice(0, MAX_PHOTOS - photos.length)) {
        prepared.push(await prepareShopPhoto(asset));
      }
      setPhotos((prev) => [...prev, ...prepared]);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not add that photo. Try again.');
    } finally {
      setIsProcessingPhoto(false);
    }
  }

  const removePhoto = (index: number) => {
    removePreparedPhoto(photos[index] ?? null);
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  async function postListing() {
    setError(null);

    if (!user) {
      setError('Sign in to post a listing. Guest preview listings are not saved.');
      return;
    }

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const priceCents = parsePriceCents(price);

    if (!trimmedName) {
      setError('Item name is required.');
      return;
    }
    if (trimmedName.length > 100) {
      setError('Item name must be 100 characters or fewer.');
      return;
    }
    if (priceCents === null) {
      setError('Enter a valid price like 12 or 12.50, or leave it blank if free.');
      return;
    }
    if (trimmedDescription.length > 2000) {
      setError('Description must be 2000 characters or fewer.');
      return;
    }

    setIsSaving(true);
    let listingId: string | null = null;
    const uploadedPaths: string[] = [];

    try {
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .insert({
          user_id: user.id,
          shop_id: selectedShopId,
          name: trimmedName,
          description: trimmedDescription,
          price_cents: priceCents,
          condition: CONDITION_DB[condition],
          status: availability.toLowerCase(),
          published_at: new Date().toISOString(),
        })
        .select('id')
        .single();
      if (listingError) throw listingError;
      listingId = listing.id;

      const tagIds = dbTags.filter((t) => selectedTags.includes(t.name)).map((t) => t.id);
      if (tagIds.length > 0) {
        const { error: tagError } = await supabase
          .from('listing_tags')
          .insert(tagIds.map((tag_id) => ({ listing_id: listing.id, tag_id })));
        if (tagError) throw tagError;
      }

      for (let i = 0; i < photos.length; i++) {
        const photo = photos[i];
        const path = `${user.id}/listings/${listing.id}/${Date.now()}-${i}.jpg`;
        const body = await readShopPhoto(photo);
        const { error: uploadError } = await supabase.storage
          .from(MEDIA_BUCKET)
          .upload(path, body, { contentType: 'image/jpeg', upsert: false });
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
      }

      if (uploadedPaths.length > 0) {
        const { error: imageError } = await supabase
          .from('listing_images')
          .insert(
            uploadedPaths.map((storage_path, position) => ({
              listing_id: listing.id,
              storage_path,
              position,
            })),
          );
        if (imageError) throw imageError;
      }

      photos.forEach((p) => removePreparedPhoto(p));
      router.dismissTo('/(tabs)/my-items');
    } catch (e) {
      // Roll back so a failed post never leaves a half-created listing behind.
      if (uploadedPaths.length > 0) {
        await supabase.storage.from(MEDIA_BUCKET).remove(uploadedPaths);
      }
      if (listingId) {
        await supabase.from('listings').delete().eq('id', listingId);
      }
      const message = e instanceof Error ? e.message : (e as { message?: string })?.message;
      setError(message ? `Could not post listing: ${message}` : 'Could not post listing. Try again.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.navBar}>
          <TouchableOpacity accessibilityRole="button" onPress={() => goBack('/(tabs)/my-items')}>
            <Text style={styles.navCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.navTitle}>New listing</Text>
          <TouchableOpacity accessibilityRole="button" disabled={isSaving} onPress={() => void postListing()}>
            {isSaving ? (
              <ActivityIndicator color="#111111" size="small" />
            ) : (
              <Text style={styles.navPost}>Post</Text>
            )}
          </TouchableOpacity>
        </View>

        {isGuest ? (
          <ErrorMessage message="Guest preview: you can explore this form, but posting requires signing in." />
        ) : null}
        {error ? <ErrorMessage message={error} /> : null}

        {/* Photos */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photosRow}>
          <TouchableOpacity accessibilityRole="button" style={styles.photoBtn} disabled={isProcessingPhoto || isSaving} onPress={() => void addPhotos('camera')}>
            <Ionicons name="camera-outline" size={22} color="#3D3D3D" />
            <Text style={styles.photoBtnText}>Take photo</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" style={styles.photoBtn} disabled={isProcessingPhoto || isSaving} onPress={() => void addPhotos('library')}>
            <Ionicons name="image-outline" size={22} color="#3D3D3D" />
            <Text style={styles.photoBtnText}>Library</Text>
          </TouchableOpacity>
          {isProcessingPhoto ? <ActivityIndicator color="#111111" style={{ width: 84 }} /> : null}
          {photos.map((p, i) => (
            <View key={p.uri + i} style={styles.photoThumb}>
              <Image source={{ uri: p.uri }} style={styles.photoImage} />
              <TouchableOpacity
                accessibilityLabel="Remove photo"
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => removePhoto(i)}
                style={styles.photoRemove}
              >
                <Ionicons name="close" size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        {/* Item name */}
        <View style={styles.field}>
          <Text style={styles.label}>Item name</Text>
          <TextInput
            accessibilityLabel="Item name"
            value={name}
            onChangeText={setName}
            placeholder="What are you listing?"
            placeholderTextColor="#A8A8A8"
            style={styles.input}
            maxLength={100}
          />
        </View>

        {/* Price */}
        <View style={styles.field}>
          <Text style={styles.label}>Price</Text>
          <TextInput
            accessibilityLabel="Price"
            value={price}
            onChangeText={setPrice}
            placeholder="$0  —  leave blank if free"
            placeholderTextColor="#A8A8A8"
            style={styles.input}
            keyboardType="decimal-pad"
          />
        </View>

        {/* Tags */}
        <View style={styles.field}>
          <Text style={styles.label}>Tags  <Text style={styles.labelHint}>pick all that apply</Text></Text>
          <View style={styles.tagsWrap}>
            {tagNames.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  onPress={() => toggleTag(tag)}
                  style={[styles.tagChip, active && styles.tagChipActive]}
                >
                  <Text style={[styles.tagChipText, active && styles.tagChipTextActive]}>{tag}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Condition */}
        <View style={styles.field}>
          <Text style={styles.label}>Condition</Text>
          <View style={styles.chipsRow}>
            {CONDITIONS.map((c) => (
              <TouchableOpacity
                key={c}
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
            placeholderTextColor="#A8A8A8"
            style={styles.textarea}
            multiline
            numberOfLines={4}
            maxLength={2000}
          />
        </View>

        {/* Availability */}
        <View style={styles.field}>
          <Text style={styles.label}>Availability</Text>
          <View style={styles.availRow}>
            {AVAILABILITY.map((a, i) => (
              <TouchableOpacity
                key={a}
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
        </View>

        {/* Optional shop */}
        <View style={styles.field}>
          <Text style={styles.label}>Shop  <Text style={styles.labelHint}>optional</Text></Text>
          <TouchableOpacity
            style={[styles.shopRow, selectedShopId === null && styles.shopSelected]}
            onPress={() => setSelectedShopId(null)}
          >
            <Ionicons name="storefront-outline" size={20} color="#5C5C5C" />
            <View style={styles.shopInfo}>
              <Text style={styles.shopRowTitle}>No shop selected</Text>
              <Text style={styles.shopRowSub}>Group items into a shop for a shareable storefront</Text>
            </View>
            {selectedShopId === null ? <Ionicons name="checkmark" size={18} color="#111111" /> : null}
          </TouchableOpacity>
          {shopOptions.map((s) => (
            <TouchableOpacity
              key={s.id}
              onPress={() => setSelectedShopId(s.id)}
              style={[styles.shopRow, styles.shopOption, selectedShopId === s.id && styles.shopSelected]}
            >
              <View style={[styles.shopDot, { backgroundColor: s.color }]} />
              <Text style={styles.shopOptionName}>{s.name}</Text>
              {selectedShopId === s.id ? <Ionicons name="checkmark" size={18} color="#111111" /> : null}
            </TouchableOpacity>
          ))}
          {user && shopOptions.length === 0 ? (
            <Text style={styles.shopRowSub}>You have no shops yet. Create one from the Me tab.</Text>
          ) : null}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 16 },
  navBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 44 },
  navCancel: { fontSize: 15, color: '#111111' },
  navTitle: { fontSize: 17, fontWeight: '600', color: '#111111' },
  navPost: { fontSize: 15, fontWeight: '600', color: '#111111' },
  photosRow: { flexDirection: 'row', gap: 10 },
  photoBtn: {
    width: 84,
    height: 84,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#A8A8A8',
    borderRadius: 10,
    backgroundColor: '#F7F7F7',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoBtnText: { fontSize: 12, color: '#3D3D3D' },
  photoThumb: { width: 84, height: 84, borderRadius: 10, backgroundColor: '#EDEDED', overflow: 'hidden' },
  photoImage: { width: 84, height: 84 },
  photoRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '500', color: '#111111' },
  labelHint: { fontSize: 12, fontWeight: '400', color: '#5C5C5C' },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#111111',
  },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagChip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagChipActive: { backgroundColor: '#111111', borderColor: '#111111' },
  tagChipText: { fontSize: 13, color: '#111111' },
  tagChipTextActive: { color: '#FFFFFF' },
  chipsRow: { flexDirection: 'row', gap: 8 },
  chip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: '#111111', borderColor: '#111111' },
  chipText: { fontSize: 13, color: '#111111' },
  chipTextActive: { color: '#FFFFFF' },
  textarea: {
    height: 88,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    fontSize: 15,
    color: '#111111',
    textAlignVertical: 'top',
  },
  availRow: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
    overflow: 'hidden',
  },
  availBtn: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  availBtnBorder: { borderLeftWidth: 1, borderLeftColor: '#CFCFCF' },
  availBtnActive: { backgroundColor: '#111111' },
  availText: { fontSize: 14, color: '#111111' },
  availTextActive: { color: '#FFFFFF', fontWeight: '500' },
  shopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
  },
  shopSelected: { borderColor: '#111111', borderWidth: 2 },
  shopOption: {
    marginTop: 6,
    borderColor: '#E0E0E0',
  },
  shopInfo: { flex: 1 },
  shopRowTitle: { fontSize: 15, fontWeight: '500', color: '#111111' },
  shopRowSub: { fontSize: 12, color: '#5C5C5C', marginTop: 1 },
  shopDot: { width: 24, height: 24, borderRadius: 12 },
  shopOptionName: { flex: 1, fontSize: 15, color: '#111111' },
});
