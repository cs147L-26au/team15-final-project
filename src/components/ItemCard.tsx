import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { Item } from '../mock-data';
import StatusPill from './StatusPill';

export default function ItemCard({ item }: { item: Item }) {
  return (
    <View style={styles.container}>
      <TouchableOpacity accessibilityLabel={`${item.name}, $${item.price}, ${item.status}`} accessibilityRole="button" onPress={() => router.push('/item-detail')} activeOpacity={0.8}>
        <View style={styles.photoWrap}>
          <View style={styles.photo} />
          <TouchableOpacity accessibilityLabel={`Save ${item.name}`} accessibilityRole="button" style={styles.bookmarkBtn} hitSlop={8}>
            <Ionicons name="bookmark-outline" size={18} color="#111111" />
          </TouchableOpacity>
          <TouchableOpacity accessibilityLabel={`Add ${item.name} to cart`} accessibilityRole="button" style={styles.cartBtn} hitSlop={8}>
            <Ionicons name="add" size={16} color="#111111" />
          </TouchableOpacity>
        </View>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <View style={styles.row}>
          <Text style={styles.price}>${item.price}</Text>
          <StatusPill status={item.status} />
        </View>
        {item.cartCount > 0 && (
          <Text style={styles.socialProof}>
            {item.cartCount} in cart · {item.bookmarkCount} saved
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'relative' },
  photoWrap: { position: 'relative' },
  photo: { height: 112, backgroundColor: '#EDEDED', borderRadius: 10 },
  bookmarkBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBtn: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 14, fontWeight: '500', marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  price: { fontSize: 14, fontWeight: '600' },
  socialProof: { fontSize: 11, color: '#5C5C5C', marginTop: 2 },
});
