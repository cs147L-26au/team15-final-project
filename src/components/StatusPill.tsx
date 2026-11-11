import { View, Text, StyleSheet } from 'react-native';
import type { Status } from '../mock-data';

export default function StatusPill({ status }: { status: Status }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.text}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  text: {
    fontSize: 11,
    color: '#3D3D3D',
  },
});
