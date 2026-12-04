import { View, StyleSheet } from 'react-native';
import { Text } from './Typography';
import type { Status } from '../lib/listing-display';
import { type Colors } from '../theme';
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

// Color makes availability readable at a glance; the word keeps it accessible.
const tonesFor = (colors: Colors): Record<Status, { background: string; color: string; dot: string }> => ({
  Available: { background: colors.successSurface, color: colors.success, dot: '#2E9E55' },
  Reserved: { background: colors.warningSurface, color: colors.warning, dot: '#D99A1E' },
  Sold: { background: colors.surfaceStrong, color: colors.textSecondary, dot: colors.textMuted },
});

export default function StatusPill({ status, size = 'small' }: { status: Status; size?: 'small' | 'large' }) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const tones = tonesFor(colors);
  const tone = tones[status] ?? tones.Available;
  const large = size === 'large';
  return (
    <View style={[styles.pill, large && styles.pillLarge, { backgroundColor: tone.background }]}>
      <View style={[styles.dot, large && styles.dotLarge, { backgroundColor: tone.dot }]} />
      <Text style={[styles.text, large && styles.textLarge, { color: tone.color }]}>{status}</Text>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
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
