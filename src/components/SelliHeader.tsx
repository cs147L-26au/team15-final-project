import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from './Typography';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useOffers } from '../providers/OffersProvider';
import Wordmark from './Wordmark';
import { type Colors } from '../theme';
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

export default function SelliHeader() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { actionCount } = useOffers();
  return (
    <View style={styles.row}>
      <Wordmark />
      <View style={styles.actions}>
        <TouchableOpacity
          accessibilityHint="Offers you've made and offers on your listings"
          accessibilityLabel={actionCount > 0 ? `Offers, ${actionCount} need you` : 'Offers'}
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.push('/offers')}
          style={styles.iconBtn}
        >
          <Ionicons name="pricetags-outline" size={22} color={colors.text} />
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
          <Ionicons name="notifications-outline" size={22} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityLabel="Settings"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.push('/settings')}
          style={styles.iconBtn}
        >
          <Ionicons name="settings-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  // Light and compact: the wordmark and three icons (Offers, Alerts, Settings), nothing else.
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 44,
  },
  actions: { flexDirection: 'row', gap: 2, marginRight: -8 },
  badge: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.background,
  },
  badgeText: { color: colors.background, fontSize: 10, fontWeight: '800' },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
