import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors } from '../theme';

export default function SelliHeader() {
  return (
    <View style={styles.row}>
      <Text style={styles.logo}>Selli</Text>
      <View style={styles.actions}>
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
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
