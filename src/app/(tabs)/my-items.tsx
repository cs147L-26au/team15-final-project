import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ITEMS, CART_ITEM_IDS, BOOKMARKED_ITEM_IDS, SHOPS } from '../../mock-data';
import SelliHeader from '../../components/SelliHeader';
import StatusPill from '../../components/StatusPill';
import GuestPreviewBanner from '../../components/GuestPreviewBanner';
import { useAuth } from '../../providers/AuthProvider';

export default function MyItemsScreen() {
  const { isGuest } = useAuth();
  const cartItems = CART_ITEM_IDS.map((id) => ITEMS.find((i) => i.id === id)).filter(Boolean) as typeof ITEMS;
  const bookmarkedItems = BOOKMARKED_ITEM_IDS.map((id) => ITEMS.find((i) => i.id === id)).filter(Boolean) as typeof ITEMS;

  const renderRow = (item: (typeof ITEMS)[number], rightSlot: React.ReactNode) => {
    const shop = SHOPS.find((s) => s.id === item.shopId);
    return (
      <View key={item.id} style={styles.row}>
        <TouchableOpacity style={styles.rowInner} onPress={() => router.push('/item-detail')} activeOpacity={0.8}>
          <View style={styles.thumb} />
          <View style={styles.info}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.shopName}>{shop?.name ?? ''}</Text>
            <View style={styles.priceRow}>
              <Text style={styles.price}>${item.price}</Text>
              <StatusPill status={item.status} />
            </View>
          </View>
        </TouchableOpacity>
        {rightSlot}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SelliHeader />
        <GuestPreviewBanner />
        <Text style={styles.title}>My Items</Text>

        {isGuest ? (
          <>
            <Text style={styles.sectionHeader}>In cart ({cartItems.length})</Text>
            <View style={styles.list}>
              {cartItems.map((item) =>
                renderRow(
                  item,
                  <TouchableOpacity style={styles.iconBtn} hitSlop={8}>
                    <Ionicons name="trash-outline" size={20} color="#5C5C5C" />
                  </TouchableOpacity>,
                )
              )}
            </View>

            <Text style={[styles.sectionHeader, styles.sectionHeaderSpaced]}>Saved ({bookmarkedItems.length})</Text>
            <View style={styles.list}>
              {bookmarkedItems.map((item) =>
                renderRow(
                  item,
                  <TouchableOpacity style={styles.iconBtn} hitSlop={8}>
                    <Ionicons name="bookmark" size={20} color="#111111" />
                  </TouchableOpacity>,
                )
              )}
            </View>
          </>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="bag-outline" size={32} color="#767676" />
            <Text style={styles.emptyTitle}>No saved items yet</Text>
            <Text style={styles.emptyDescription}>
              Cart and saved-item data will appear here after live listings are connected.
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
  content: { padding: 20, gap: 4 },
  title: { fontSize: 28, fontWeight: '700', color: '#111111', marginBottom: 12 },
  sectionHeader: { fontSize: 17, fontWeight: '600', color: '#111111', marginBottom: 4 },
  sectionHeaderSpaced: { marginTop: 20 },
  list: { flexDirection: 'column' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  rowInner: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  thumb: { width: 72, height: 72, borderRadius: 10, backgroundColor: '#EDEDED' },
  info: { flex: 1, gap: 2 },
  itemName: { fontSize: 15, fontWeight: '600', color: '#111111' },
  shopName: { fontSize: 13, color: '#5C5C5C' },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  price: { fontSize: 14, fontWeight: '600', color: '#111111' },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#F7F7F7',
    borderRadius: 12,
    gap: 8,
    padding: 24,
  },
  emptyTitle: { color: '#111111', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  emptyDescription: { color: '#5C5C5C', fontSize: 13, lineHeight: 20, textAlign: 'center' },
});
