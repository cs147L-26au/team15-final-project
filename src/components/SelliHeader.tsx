import { View, Text, TouchableOpacity, StyleSheet, Platform, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useOffers } from '../providers/OffersProvider';
import { colors } from '../theme';

/** Placeholder until messaging ships; shared by every screen with a messages icon. */
export function showMessagesComingSoon() {
  Alert.alert(
    'Messages are coming soon',
    "Soon you'll be able to chat with buyers and sellers right here. For now, tap Contact seller on a listing to email them and plan your pickup.",
    [{ text: 'Got it' }],
  );
}

export default function SelliHeader() {
  const { actionCount } = useOffers();
  return (
    <View style={styles.row}>
      <Text style={styles.logo}>Selli</Text>
      <View style={styles.actions}>
        <TouchableOpacity
          accessibilityHint="Offers you've made and offers on your listings"
          accessibilityLabel={actionCount > 0 ? `Offers, ${actionCount} need you` : 'Offers'}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.push('/offers')}
          style={styles.iconBtn}
        >
          <Ionicons name="pricetags-outline" size={24} color={colors.text} />
          {actionCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{actionCount > 9 ? '9+' : actionCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityHint="Get notified when items you want are listed"
          accessibilityLabel="Item alerts"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.push('/alerts')}
          style={styles.iconBtn}
        >
          <Ionicons name="notifications-outline" size={24} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityHint="Messaging is coming soon"
          accessibilityLabel="Messages"
          accessibilityRole="button"
          hitSlop={8}
          onPress={showMessagesComingSoon}
          style={styles.iconBtn}
        >
          <Ionicons name="chatbubbles-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 4,
  },
  logo: {
    fontSize: 28,
    color: colors.text,
    ...Platform.select({
      ios: { fontFamily: 'Snell Roundhand' },
      default: { fontFamily: 'serif', fontStyle: 'italic' as const },
    }),
  },
  actions: { flexDirection: 'row', gap: 4 },
  badge: {
    position: 'absolute',
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  badgeText: { color: colors.onPrimary, fontSize: 11, fontWeight: '700' },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
