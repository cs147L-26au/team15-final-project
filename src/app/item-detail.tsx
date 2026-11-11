import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ITEMS, SHOPS } from '../mock-data';
import StatusPill from '../components/StatusPill';

export default function ItemDetailScreen() {
  const item = ITEMS[0];
  const shop = item.shopId ? SHOPS.find((s) => s.id === item.shopId) : undefined;

  return (
    <View style={styles.root}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Photo area */}
        <View style={styles.photoArea}>
          <SafeAreaView style={styles.photoNav} edges={['top']}>
            <TouchableOpacity style={styles.circleBtn} onPress={() => router.back()}>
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
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { paddingBottom: 100 },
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
  photoLabel: { fontSize: 13, color: '#5C5C5C', marginBottom: 20 },
  dotRow: { flexDirection: 'row', gap: 6, marginBottom: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#A8A8A8' },
  dotActive: { backgroundColor: '#111111' },
  body: { padding: 20, gap: 12 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  itemName: { flex: 1, fontSize: 22, fontWeight: '700', color: '#111111' },
  price: { fontSize: 22, fontWeight: '600', color: '#111111' },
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
