import { View, Text, StyleSheet } from 'react-native';
import type { Status } from '../lib/listing-display';
import { colors } from '../theme';

// Color makes availability readable at a glance; the word keeps it accessible.
const TONES: Record<Status, { background: string; color: string; dot: string }> = {
  Available: { background: colors.successSurface, color: colors.success, dot: '#2E9E55' },
  Reserved: { background: '#FFF3DC', color: '#7A4F00', dot: '#D99A1E' },
  Sold: { background: '#EDEDED', color: '#4D4D4D', dot: colors.textMuted },
};

export default function StatusPill({ status, size = 'small' }: { status: Status; size?: 'small' | 'large' }) {
  const tone = TONES[status] ?? TONES.Available;
  const large = size === 'large';
  return (
    <View style={[styles.pill, large && styles.pillLarge, { backgroundColor: tone.background }]}>
      <View style={[styles.dot, large && styles.dotLarge, { backgroundColor: tone.dot }]} />
      <Text style={[styles.text, large && styles.textLarge, { color: tone.color }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 999,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  pillLarge: { gap: 6, paddingHorizontal: 10, paddingVertical: 4 },
  dot: { borderRadius: 3, height: 6, width: 6 },
  dotLarge: { borderRadius: 4, height: 8, width: 8 },
  text: { fontSize: 11, fontWeight: '500' },
  textLarge: { fontSize: 13, fontWeight: '600' },
});
