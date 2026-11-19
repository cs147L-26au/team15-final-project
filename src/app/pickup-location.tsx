import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { goBack } from '../lib/navigation';
import { PICKUP_RESULTS } from '../mock-data';

export default function PickupLocationScreen() {
  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.navBar}>
            <TouchableOpacity style={styles.backBtn} onPress={() => goBack('/(tabs)')}>
              <Ionicons name="chevron-back" size={22} color="#111111" />
            </TouchableOpacity>
            <Text style={styles.navTitle}>Pickup location</Text>
          </View>

          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={18} color="#5C5C5C" />
            <TextInput
              defaultValue="Huang Engineering"
              style={styles.searchInput}
            />
          </View>

          <Text style={styles.hint}>Pick a public place, such as a dorm lobby or library entrance.</Text>

          <View style={styles.results}>
            {PICKUP_RESULTS.map((r) => (
              <TouchableOpacity key={r.id} style={styles.resultRow}>
                <Ionicons name="location-outline" size={20} color="#5C5C5C" />
                <View style={styles.resultInfo}>
                  <Text style={styles.placeName}>{r.placeName}</Text>
                  <Text style={styles.placeAddr}>{r.address}</Text>
                </View>
                {r.selected && (
                  <Ionicons name="checkmark" size={20} color="#111111" />
                )}
              </TouchableOpacity>
            ))}
          </View>

          {/* Map preview placeholder */}
          <View style={styles.mapPreview}>
            <Text style={styles.mapPreviewText}>Map preview of selected place</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Pickup instructions</Text>
            <TextInput
              placeholder="e.g. Text me when you arrive"
              placeholderTextColor="#A8A8A8"
              style={styles.input}
            />
          </View>

          {/* Bottom spacer for CTA */}
          <View style={{ height: 110 }} />
        </ScrollView>
      </SafeAreaView>

      {/* CTA */}
      <View style={styles.cta}>
        <TouchableOpacity style={styles.ctaBtn} onPress={() => goBack('/(tabs)')}>
          <Text style={styles.ctaBtnText}>Use this location</Text>
        </TouchableOpacity>
        <Text style={styles.attribution}>Powered by Google Maps</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 14 },
  navBar: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44 },
  backBtn: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  navTitle: { fontSize: 17, fontWeight: '600', color: '#111111' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#111111',
    borderRadius: 10,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#111111' },
  hint: { fontSize: 12, color: '#5C5C5C' },
  results: { flexDirection: 'column' },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  resultInfo: { flex: 1 },
  placeName: { fontSize: 15, fontWeight: '500', color: '#111111' },
  placeAddr: { fontSize: 12, color: '#5C5C5C', marginTop: 2 },
  mapPreview: {
    height: 150,
    borderRadius: 12,
    backgroundColor: '#E9E9E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPreviewText: { fontSize: 12, color: '#5C5C5C' },
  field: { gap: 6 },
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
    gap: 8,
  },
  ctaBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  attribution: { fontSize: 11, color: '#5C5C5C', textAlign: 'center' },
});
