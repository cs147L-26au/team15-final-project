import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SHOPS, ITEMS, ITEM_TAGS } from '../../mock-data';
import ShopCard from '../../components/ShopCard';
import ItemCard from '../../components/ItemCard';
import SelliHeader from '../../components/SelliHeader';
import GuestPreviewBanner from '../../components/GuestPreviewBanner';
import { useAuth } from '../../providers/AuthProvider';

const BROWSE_TAGS = ['All', ...ITEM_TAGS.slice(0, 5)] as string[];

export default function BrowseScreen() {
  const { isGuest } = useAuth();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SelliHeader />
        <GuestPreviewBanner />
        <Text style={styles.title}>Browse</Text>

        {isGuest ? (
          <>
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={18} color="#5C5C5C" />
              <TextInput
                placeholder="Search items"
                placeholderTextColor="#5C5C5C"
                style={styles.searchInput}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              <TouchableOpacity style={[styles.chip, { marginRight: 4 }]}>
                <Text style={styles.chipText}>Sort: Price</Text>
              </TouchableOpacity>
              {BROWSE_TAGS.map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.chip, f === 'All' && styles.chipActive]}
                >
                  <Text style={[styles.chipText, f === 'All' && styles.chipTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Shops near campus</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/map')}>
                <Text style={styles.seeMap}>See map</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.shopsRow}>
              {SHOPS.map((shop) => (
                <ShopCard key={shop.id} shop={shop} />
              ))}
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Recent listings</Text>

            <View style={styles.grid}>
              {ITEMS.map((item) => (
                <View key={item.id} style={styles.gridItem}>
                  <ItemCard item={item} />
                </View>
              ))}
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="storefront-outline" size={32} color="#767676" />
            <Text style={styles.emptyTitle}>No marketplace listings yet</Text>
            <Text style={styles.emptyDescription}>
              Real shops and listings will appear here after marketplace data is connected. Sample
              wireframes are only shown in Guest Preview.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', color: '#111111' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#111111' },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  chip: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: { backgroundColor: '#111111', borderColor: '#111111' },
  chipRight: { marginLeft: 'auto' },
  chipText: { fontSize: 13, color: '#111111' },
  chipTextActive: { color: '#FFFFFF' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111111' },
  seeMap: { fontSize: 13, color: '#111111' },
  shopsRow: { flexDirection: 'row', gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridItem: { width: '47%' },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#F7F7F7',
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
    padding: 24,
  },
  emptyTitle: { color: '#111111', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  emptyDescription: { color: '#5C5C5C', fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
