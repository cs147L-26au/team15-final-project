import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'] as const;
const AVAILABILITY = ['Available', 'Reserved', 'Sold'] as const;

export default function AddListingScreen() {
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
          <TextInput placeholder="Item name" placeholderTextColor="#A8A8A8" style={styles.input} />
        </View>

        {/* Price + Category */}
        <View style={styles.row}>
          <View style={[styles.field, styles.flex1]}>
            <Text style={styles.label}>Price</Text>
            <TextInput placeholder="$" placeholderTextColor="#A8A8A8" style={styles.input} keyboardType="decimal-pad" />
          </View>
          <View style={[styles.field, styles.flex1]}>
            <Text style={styles.label}>Category</Text>
            <View style={styles.selectBox}>
              <Text style={styles.selectText}>Choose</Text>
              <Ionicons name="chevron-down" size={16} color="#5C5C5C" />
            </View>
          </View>
        </View>

        {/* Condition */}
        <View style={styles.field}>
          <Text style={styles.label}>Condition</Text>
          <View style={styles.chipsRow}>
            {CONDITIONS.map((c) => (
              <TouchableOpacity
                key={c}
                style={[styles.chip, c === 'Like new' && styles.chipActive]}
              >
                <Text style={[styles.chipText, c === 'Like new' && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description */}
        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            placeholder="Size, wear, what is included"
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
                style={[
                  styles.availBtn,
                  i > 0 && styles.availBtnBorder,
                  a === 'Available' && styles.availBtnActive,
                ]}
              >
                <Text style={[styles.availText, a === 'Available' && styles.availTextActive]}>{a}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 14 },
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
  field: { gap: 6 },
  flex1: { flex: 1 },
  label: { fontSize: 13, fontWeight: '500', color: '#111111' },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#111111',
  },
  row: { flexDirection: 'row', gap: 10 },
  selectBox: {
    height: 44,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: { fontSize: 15, color: '#111111' },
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
    height: 80,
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
});
