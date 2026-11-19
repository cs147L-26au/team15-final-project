import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { goBack } from '../lib/navigation';
import { SHOPS, ITEMS } from '../mock-data';
import StatusPill from '../components/StatusPill';

export default function ShopScreen() {
  const shop = SHOPS[0];
  const shopItems = ITEMS.filter((i) => i.shopId === shop.id);
  const paymentParts = [
    shop.venmo ? `Venmo ${shop.venmo}` : null,
    shop.zelle ? 'Zelle' : null,
    shop.cashApp ? `Cash App ${shop.cashApp}` : null,
  ].filter(Boolean).join(' · ');

  return (
    <View style={styles.root}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Cover */}
        <View style={[styles.cover, { backgroundColor: shop.theme }]}>
          <SafeAreaView style={styles.coverNav} edges={['top']}>
            <TouchableOpacity style={styles.circleBtn} onPress={() => goBack('/(tabs)')}>
              <Ionicons name="chevron-back" size={20} color="#111111" />
            </TouchableOpacity>
          </SafeAreaView>
        </View>

        <View style={styles.body}>
          {/* Avatar */}
          <View style={styles.shopAvatar} />

          <View>
            <Text style={styles.shopName}>{shop.name}</Text>
            <Text style={styles.shopMeta}>{shop.sellerName} · Moving out {shop.movingOutDate}</Text>
          </View>

          <Text style={styles.description}>{shop.description}</Text>

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.contactBtn}>
              <Text style={styles.contactBtnText}>Contact seller</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareBtn}>
              <Ionicons name="share-outline" size={18} color="#111111" />
              <Text style={styles.shareBtnText}>Share shop</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.pickupCard} onPress={() => router.push('/(tabs)/map')}>
            <View style={styles.pickupMapThumb} />
            <View style={styles.pickupInfo}>
              <Text style={styles.pickupTitle}>Pickup at {shop.pickupSpot}</Text>
              <Text style={styles.pickupSub}>{shop.pickupInstructions}</Text>
            </View>
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentText}>Pays with {paymentParts}</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.itemsHeader}>
            <Text style={styles.itemsTitle}>Items ({shopItems.length})</Text>
            <TouchableOpacity>
              <Text style={styles.sortText}>Sort: Price</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.itemsGrid}>
            {shopItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.gridItem}
                onPress={() => router.push('/item-detail')}
                activeOpacity={0.8}
              >
                <View style={styles.gridThumb} />
                <Text style={styles.gridName} numberOfLines={1}>{item.name}</Text>
                <View style={styles.gridMeta}>
                  <Text style={styles.gridPrice}>${item.price} · </Text>
                  <StatusPill status={item.status} />
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { paddingBottom: 40 },
  cover: { height: 170 },
  coverNav: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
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
  body: { paddingHorizontal: 20, gap: 12 },
  shopAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EDEDED',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    marginTop: -36,
  },
  shopName: { fontSize: 22, fontWeight: '700', color: '#111111' },
  shopMeta: { fontSize: 13, color: '#5C5C5C', marginTop: 2 },
  description: { fontSize: 14, lineHeight: 21, color: '#3D3D3D' },
  actionsRow: { flexDirection: 'row', gap: 10 },
  contactBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactBtnText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  shareBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shareBtnText: { fontSize: 15, color: '#111111' },
  pickupCard: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  pickupMapThumb: { width: 48, height: 48, borderRadius: 8, backgroundColor: '#EDEDED' },
  pickupInfo: {},
  pickupTitle: { fontSize: 14, fontWeight: '600', color: '#111111' },
  pickupSub: { fontSize: 12, color: '#5C5C5C', marginTop: 2 },
  paymentInfo: { borderTopWidth: 1, borderTopColor: '#E0E0E0', paddingTop: 8 },
  paymentText: { fontSize: 13, color: '#3D3D3D' },
  itemsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  itemsTitle: { fontSize: 17, fontWeight: '600', color: '#111111' },
  sortText: { fontSize: 13, color: '#111111' },
  itemsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridItem: { width: '30%' },
  gridThumb: { height: 96, backgroundColor: '#EDEDED', borderRadius: 8 },
  gridName: { fontSize: 13, fontWeight: '500', marginTop: 4, color: '#111111' },
  gridMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  gridPrice: { fontSize: 12, color: '#3D3D3D' },
});
