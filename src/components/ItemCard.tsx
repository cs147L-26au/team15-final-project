import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { Item } from '../mock-data';
import StatusPill from './StatusPill';

export default function ItemCard({ item }: { item: Item }) {
  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.push('/item-detail')} activeOpacity={0.8}>
        <View style={styles.photo} />
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <View style={styles.row}>
          <Text style={styles.price}>${item.price}</Text>
          <StatusPill status={item.status} />
        </View>
      </TouchableOpacity>
      <TouchableOpacity style={styles.heartBtn} hitSlop={8}>
        <Ionicons name="heart-outline" size={18} color="#111111" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'relative' },
  photo: { height: 112, backgroundColor: '#EDEDED', borderRadius: 10 },
  name: { fontSize: 14, fontWeight: '500', marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  price: { fontSize: 14, fontWeight: '600' },
  heartBtn: {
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
});
