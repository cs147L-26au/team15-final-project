import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SHOPS, ITEMS } from '../../mock-data';
import StatusPill from '../../components/StatusPill';

export default function MyShopsScreen() {
  const shop = SHOPS[0];
  const shopItems = ITEMS.filter((i) => i.shopId === shop.id);
  const standaloneItems = ITEMS.filter((i) => !i.shopId);
  const available = shopItems.filter((i) => i.status === 'Available').length;
  const reserved = shopItems.filter((i) => i.status === 'Reserved').length;
  const sold = shopItems.filter((i) => i.status === 'Sold').length;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>My Shops</Text>

        {/* Primary CTA: list without a shop */}
        <TouchableOpacity style={styles.listItemBtn} onPress={() => router.push('/add-listing')}>
          <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
          <Text style={styles.listItemBtnText}>List an item</Text>
        </TouchableOpacity>

        {/* Standalone listings */}
        {standaloneItems.length > 0 && (
          <>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Standalone listings</Text>
              <TouchableOpacity onPress={() => router.push('/add-listing')}>
                <Text style={styles.sectionAction}>+ Add</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.listingsList}>
              {standaloneItems.map((item) => (
                <View key={item.id} style={styles.listingRow}>
                  <View style={styles.listingThumb} />
                  <View style={styles.listingInfo}>
                    <Text style={styles.listingName}>{item.name}</Text>
                    <Text style={styles.listingPrice}>${item.price}</Text>
                    <View style={styles.tagsRow}>
                      {item.tags.map((t) => (
                        <View key={t} style={styles.tagChip}>
                          <Text style={styles.tagText}>{t}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                  <View style={styles.statusCol}>
                    <Text style={styles.statusLabel}>Status</Text>
                    <StatusPill status={item.status} />
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Shops section */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Your shops</Text>
          <TouchableOpacity style={styles.newShopBtn} onPress={() => router.push('/create-shop')}>
            <Text style={styles.newShopText}>+ New shop</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.shopCard}>
          <View style={[styles.cover, { backgroundColor: shop.theme }]} />
          <View style={styles.shopCardBody}>
            <View style={styles.shopCardRow}>
              <View style={styles.shopCardInfo}>
                <Text style={styles.shopName}>{shop.name}</Text>
                <Text style={styles.shopStats}>{available} available · {reserved} reserved · {sold} sold</Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/create-shop')}>
                <Text style={styles.editLink}>Edit</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.actionPrimary} onPress={() => router.push('/add-listing')}>
                <Text style={styles.actionPrimaryText}>Add listing</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionSecondary}>
                <Text style={styles.actionSecondaryText}>Share</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionSecondary} onPress={() => router.push('/shop')}>
                <Text style={styles.actionSecondaryText}>Preview</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.listingsList}>
          {shopItems.map((item) => (
            <View key={item.id} style={styles.listingRow}>
              <View style={styles.listingThumb} />
              <View style={styles.listingInfo}>
                <Text style={styles.listingName}>{item.name}</Text>
                <Text style={styles.listingPrice}>${item.price}</Text>
              </View>
              <View style={styles.statusCol}>
                <Text style={styles.statusLabel}>Status</Text>
                <StatusPill status={item.status} />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 14 },
  title: { fontSize: 28, fontWeight: '700', color: '#111111' },
  listItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 12,
    backgroundColor: '#111111',
  },
  listItemBtnText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '600', color: '#111111' },
  sectionAction: { fontSize: 13, color: '#111111' },
  newShopBtn: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#111111',
    justifyContent: 'center',
    alignItems: 'center',
  },
  newShopText: { fontSize: 13, fontWeight: '600', color: '#111111' },
  shopCard: { borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 14, overflow: 'hidden' },
  cover: { height: 90 },
  shopCardBody: { padding: 12, gap: 10 },
  shopCardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shopCardInfo: { flex: 1 },
  shopName: { fontSize: 16, fontWeight: '600', color: '#111111' },
  shopStats: { fontSize: 12, color: '#5C5C5C', marginTop: 2 },
  editLink: { fontSize: 13, color: '#111111' },
  actionsRow: { flexDirection: 'row', gap: 8 },
  actionPrimary: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPrimaryText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  actionSecondary: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionSecondaryText: { fontSize: 14, color: '#111111' },
  listingsList: {},
  listingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  listingThumb: { width: 56, height: 56, borderRadius: 8, backgroundColor: '#EDEDED' },
  listingInfo: { flex: 1, gap: 2 },
  listingName: { fontSize: 14, fontWeight: '600', color: '#111111' },
  listingPrice: { fontSize: 13, color: '#5C5C5C' },
  tagsRow: { flexDirection: 'row', gap: 4, flexWrap: 'wrap', marginTop: 2 },
  tagChip: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  tagText: { fontSize: 10, color: '#5C5C5C' },
  statusCol: { alignItems: 'flex-end', gap: 2 },
  statusLabel: { fontSize: 11, color: '#5C5C5C' },
});
