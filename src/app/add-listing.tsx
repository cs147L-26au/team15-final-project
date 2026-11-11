import { useState } from 'react';
import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ITEM_TAGS, SHOPS } from '../mock-data';

const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;
const AVAILABILITY = ['Available', 'Reserved', 'Sold'] as const;

export default function AddListingScreen() {
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [condition, setCondition] = useState<string>('Like new');
  const [availability, setAvailability] = useState<string>('Available');

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.navCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.navTitle}>New listing</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.navPost}>Post</Text>
          </TouchableOpacity>
        </View>

        {/* Photos */}
        <View style={styles.photosRow}>
          <TouchableOpacity style={styles.photoBtn}>
            <Ionicons name="camera-outline" size={22} color="#3D3D3D" />
            <Text style={styles.photoBtnText}>Take photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.photoBtn}>
            <Ionicons name="image-outline" size={22} color="#3D3D3D" />
            <Text style={styles.photoBtnText}>Library</Text>
          </TouchableOpacity>
          <View style={styles.photoThumb} />
          <View style={styles.photoThumb} />
        </View>

        {/* Item name */}
        <View style={styles.field}>
          <Text style={styles.label}>Item name</Text>
          <TextInput placeholder="What are you listing?" placeholderTextColor="#A8A8A8" style={styles.input} />
        </View>

        {/* Price */}
        <View style={styles.field}>
          <Text style={styles.label}>Price</Text>
          <TextInput placeholder="$0  —  leave blank if free" placeholderTextColor="#A8A8A8" style={styles.input} keyboardType="decimal-pad" />
        </View>

        {/* Tags */}
        <View style={styles.field}>
          <Text style={styles.label}>Tags  <Text style={styles.labelHint}>pick all that apply</Text></Text>
          <View style={styles.tagsWrap}>
            {ITEM_TAGS.map((tag) => {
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
            placeholder="Size, wear, what's included — anything a buyer should know"
            placeholderTextColor="#A8A8A8"
            style={styles.textarea}
            multiline
            numberOfLines={4}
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
          <TouchableOpacity style={styles.shopRow}>
            <Ionicons name="storefront-outline" size={20} color="#5C5C5C" />
            <View style={styles.shopInfo}>
              <Text style={styles.shopRowTitle}>No shop selected</Text>
              <Text style={styles.shopRowSub}>Group items into a shop for a shareable storefront</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#5C5C5C" />
          </TouchableOpacity>
          {SHOPS.map((s) => (
            <TouchableOpacity key={s.id} style={[styles.shopRow, styles.shopOption]}>
              <View style={[styles.shopDot, { backgroundColor: s.theme }]} />
              <Text style={styles.shopOptionName}>{s.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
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
  photoThumb: { width: 84, height: 84, borderRadius: 10, backgroundColor: '#EDEDED' },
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
