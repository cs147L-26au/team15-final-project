import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SHOPS, ITEMS, CART_ITEM_IDS, BOOKMARKED_ITEM_IDS } from '../../mock-data';
import SelliHeader from '../../components/SelliHeader';
import StatusPill from '../../components/StatusPill';

export default function MeScreen() {
  const generalListings = ITEMS.filter((i) => !i.shopId);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SelliHeader />

        {/* Identity */}
        <View style={styles.identitySection}>
          <View style={styles.avatar} />
          <TouchableOpacity>
            <Text style={styles.changePhoto}>Change photo</Text>
          </TouchableOpacity>
          <View style={styles.nameField}>
            <Text style={styles.fieldLabel}>Display name</Text>
            <TextInput defaultValue="Alex Chen" style={styles.nameInput} />
          </View>
          <Text style={styles.email}>alex@stanford.edu</Text>
        </View>

        {/* Primary sell CTA */}
        <TouchableOpacity style={styles.listItemBtn} onPress={() => router.push('/add-listing')}>
          <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
          <Text style={styles.listItemBtnText}>List an item</Text>
        </TouchableOpacity>

        {/* General listings */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>General listings ({generalListings.length})</Text>
          <TouchableOpacity onPress={() => router.push('/add-listing')}>
            <Text style={styles.sectionAction}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {generalListings.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No standalone listings yet. Tap "List an item" to post something without a shop.</Text>
          </View>
        ) : (
          <View style={styles.listingsList}>
            {generalListings.map((item) => (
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
                <StatusPill status={item.status} />
              </View>
            ))}
          </View>
        )}

        {/* My shops */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>My shops ({SHOPS.length})</Text>
          <TouchableOpacity style={styles.newShopBtn} onPress={() => router.push('/create-shop')}>
            <Text style={styles.newShopText}>+ New shop</Text>
          </TouchableOpacity>
        </View>

        {SHOPS.map((shop) => {
          const shopItems = ITEMS.filter((i) => i.shopId === shop.id);
          const available = shopItems.filter((i) => i.status === 'Available').length;
          const reserved = shopItems.filter((i) => i.status === 'Reserved').length;
          const sold = shopItems.filter((i) => i.status === 'Sold').length;
          return (
            <View key={shop.id} style={styles.shopCard}>
              <View style={[styles.shopCover, { backgroundColor: shop.theme }]} />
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
                <View style={styles.shopActionsRow}>
                  <TouchableOpacity style={styles.shopActionPrimary} onPress={() => router.push('/add-listing')}>
                    <Text style={styles.shopActionPrimaryText}>Add listing</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.shopActionSecondary}>
                    <Text style={styles.shopActionSecondaryText}>Share</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.shopActionSecondary} onPress={() => router.push('/shop')}>
                    <Text style={styles.shopActionSecondaryText}>Preview</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}

        {/* Settings */}
        <View style={styles.settingsList}>
          <View style={styles.settingsDivider} />
          <TouchableOpacity style={styles.settingsRow} onPress={() => router.push('/(tabs)/my-items')}>
            <Text style={styles.settingsLabel}>My Items</Text>
            <Text style={styles.settingsValue}>{CART_ITEM_IDS.length + BOOKMARKED_ITEM_IDS.length}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.settingsRow}>
            <Text style={styles.settingsLabel}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 16 },

  identitySection: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#EDEDED' },
  changePhoto: { fontSize: 13, color: '#111111', textDecorationLine: 'underline' },
  nameField: { gap: 6, width: '100%' },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: '#111111' },
  nameInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#111111',
  },
  email: { fontSize: 13, color: '#5C5C5C', alignSelf: 'flex-start' },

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

  emptyState: { paddingVertical: 12 },
  emptyText: { fontSize: 13, color: '#5C5C5C', lineHeight: 20 },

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
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 },
  tagChip: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  tagText: { fontSize: 10, color: '#5C5C5C' },

  shopCard: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 14,
    overflow: 'hidden',
  },
  shopCover: { height: 72 },
  shopCardBody: { padding: 12, gap: 10 },
  shopCardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  shopCardInfo: { flex: 1 },
  shopName: { fontSize: 15, fontWeight: '600', color: '#111111' },
  shopStats: { fontSize: 12, color: '#5C5C5C', marginTop: 2 },
  editLink: { fontSize: 13, color: '#111111' },
  shopActionsRow: { flexDirection: 'row', gap: 8 },
  shopActionPrimary: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopActionPrimaryText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  shopActionSecondary: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shopActionSecondaryText: { fontSize: 13, color: '#111111' },

  settingsList: { marginTop: 4 },
  settingsDivider: { height: 1, backgroundColor: '#E0E0E0' },
  settingsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  settingsLabel: { fontSize: 15, color: '#111111' },
  settingsValue: { fontSize: 13, color: '#5C5C5C' },
});
