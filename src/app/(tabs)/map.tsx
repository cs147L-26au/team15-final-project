import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { showMessagesComingSoon } from '../../components/SelliHeader';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SELLERS, ITEMS } from '../../mock-data';
import GuestPreviewBanner from '../../components/GuestPreviewBanner';
import LivePickupMap from '../../components/LivePickupMap';
import { useAuth } from '../../providers/AuthProvider';

export default function MapScreen() {
  const { isGuest } = useAuth();
  const featured = SELLERS[0];
  const itemCount = ITEMS.filter((i) => i.sellerId === featured.id && i.status === 'Available').length;

  if (!isGuest) {
    return <LivePickupMap />;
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
          <TouchableOpacity accessibilityLabel="Messages" accessibilityRole="button" hitSlop={8} onPress={showMessagesComingSoon} style={styles.mapMsgBtn}>
            <Ionicons name="chatbubbles-outline" size={24} color="#111111" />
          </TouchableOpacity>
        </View>
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={18} color="#5C5C5C" />
            <TextInput
              placeholder="Search items or pickup spots"
              placeholderTextColor="#5C5C5C"
              style={styles.searchInput}
            />
          </View>
          <GuestPreviewBanner />
        </View>
      </SafeAreaView>

      {/* Selected pickup spot card */}
      <View style={styles.spotCard}>
        <View style={[styles.spotThumb, { backgroundColor: featured.theme }]} />
        <View style={styles.sellerInfoMock}>
          <Text style={styles.sellerNameMock}>{featured.pickupSpot}</Text>
          <Text style={styles.spotSub}>{itemCount} items available here</Text>
        </View>
        <TouchableOpacity accessibilityRole="button" style={styles.openBtn} onPress={() => router.push('/item-detail')}>
          <Text style={styles.openBtnText}>View items</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  spotCard: {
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
  spotThumb: { width: 72, height: 72, borderRadius: 10 },
  sellerInfoMock: { flex: 1, gap: 2 },
  sellerNameMock: { fontSize: 15, fontWeight: '600', color: '#111111' },
  spotSub: { fontSize: 12, color: '#5C5C5C' },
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
