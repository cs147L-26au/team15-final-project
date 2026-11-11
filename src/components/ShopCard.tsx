import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import type { Shop } from '../mock-data';
import { ITEMS } from '../mock-data';

export default function ShopCard({ shop }: { shop: Shop }) {
  const itemCount = ITEMS.filter((i) => i.shopId === shop.id).length;
  return (
    <TouchableOpacity onPress={() => router.push('/shop')} style={styles.card} activeOpacity={0.8}>
      <View style={[styles.cover, { backgroundColor: shop.theme }]} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{shop.name}</Text>
        <Text style={styles.sub} numberOfLines={1}>{shop.pickupSpot} · {itemCount} items</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    overflow: 'hidden',
  },
  cover: { height: 64 },
  info: { padding: 10 },
  name: { fontSize: 14, fontWeight: '600' },
  sub: { fontSize: 12, color: '#5C5C5C', marginTop: 2 },
});
