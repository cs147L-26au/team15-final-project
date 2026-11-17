import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SHOPS, ITEMS } from '../../mock-data';
import GuestPreviewBanner from '../../components/GuestPreviewBanner';
import SelliHeader from '../../components/SelliHeader';
import { useAuth } from '../../providers/AuthProvider';

export default function MapScreen() {
  const { isGuest } = useAuth();
  const featured = SHOPS[0];
  const itemCount = ITEMS.filter((i) => i.shopId === featured.id && i.status === 'Available').length;

  if (!isGuest) {
    return (
      <SafeAreaView style={styles.authenticatedSafe} edges={['top']}>
        <View style={styles.authenticatedContent}>
          <SelliHeader />
          <Text style={styles.authenticatedTitle}>Map</Text>
          <View style={styles.emptyState}>
            <Ionicons name="map-outline" size={32} color="#767676" />
            <Text style={styles.emptyTitle}>No locations to show yet</Text>
            <Text style={styles.emptyDescription}>
              Live map pins will appear after listings and pickup locations are connected.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.root}>
      {/* Gray map placeholder */}
      <View style={styles.mapPlaceholder}>
        <Text style={styles.mapLabel}>Map (Stanford campus)</Text>
      </View>

      {/* Fake pins */}
      <View style={[styles.pin, styles.pin1]} />
      <View style={[styles.pin, styles.pin2]} />
      <View style={[styles.pinSelected, styles.pin3]} />
      <View style={[styles.pin, styles.pin4]} />

      <SafeAreaView style={styles.overlay} edges={['top']}>
        <View style={styles.mapHeader}>
          <Text style={styles.mapLogo}>Selli</Text>
          <TouchableOpacity style={styles.mapMsgBtn} hitSlop={8}>
            <Ionicons name="chatbubbles-outline" size={24} color="#111111" />
          </TouchableOpacity>
        </View>
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={18} color="#5C5C5C" />
            <TextInput
              placeholder="Search shops on the map"
              placeholderTextColor="#5C5C5C"
              style={styles.searchInput}
            />
          </View>
          <GuestPreviewBanner />
        </View>
      </SafeAreaView>

      {/* Selected shop card */}
      <View style={styles.shopCard}>
        <View style={[styles.shopThumb, { backgroundColor: featured.theme }]} />
        <View style={styles.shopInfo}>
          <Text style={styles.shopName}>{featured.name}</Text>
          <Text style={styles.shopSub}>Pickup at {featured.pickupSpot}</Text>
          <Text style={styles.shopSub}>{itemCount} items available</Text>
        </View>
        <TouchableOpacity style={styles.openBtn} onPress={() => router.push('/shop')}>
          <Text style={styles.openBtnText}>Open shop</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  authenticatedSafe: { backgroundColor: '#FFFFFF', flex: 1 },
  authenticatedContent: { flex: 1, gap: 12, padding: 20 },
  authenticatedTitle: { color: '#111111', fontSize: 28, fontWeight: '700' },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#F7F7F7',
    borderRadius: 12,
    gap: 8,
    padding: 24,
  },
  emptyTitle: { color: '#111111', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  emptyDescription: { color: '#5C5C5C', fontSize: 13, lineHeight: 20, textAlign: 'center' },
  root: { flex: 1, backgroundColor: '#E9E9E9' },
  mapPlaceholder: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapLabel: { fontSize: 13, color: '#5C5C5C' },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0 },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  mapLogo: {
    fontSize: 28,
    color: '#111111',
    ...Platform.select({
      ios: { fontFamily: 'Snell Roundhand' },
      default: { fontFamily: 'serif', fontStyle: 'italic' as const },
    }),
  },
  mapMsgBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  searchContainer: { gap: 8, paddingHorizontal: 16, paddingTop: 8 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CFCFCF',
  },
  searchInput: { flex: 1, fontSize: 15, color: '#111111' },
  pin: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#5C5C5C',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  pin1: { top: 210, left: 80 },
  pin2: { top: 300, left: 250 },
  pin4: { top: 320, left: 300 },
  pinSelected: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#111111',
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  pin3: { top: 350, left: 160 },
  shopCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 100,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  shopThumb: { width: 72, height: 72, borderRadius: 10 },
  shopInfo: { flex: 1, gap: 2 },
  shopName: { fontSize: 15, fontWeight: '600', color: '#111111' },
  shopSub: { fontSize: 12, color: '#5C5C5C' },
  openBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  openBtnText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
});
