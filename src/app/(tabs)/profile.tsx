import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { SHOPS, CART_ITEM_IDS, BOOKMARKED_ITEM_IDS } from '../../mock-data';

export default function ProfileScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Profile</Text>

        <View style={styles.avatarSection}>
          <View style={styles.avatar} />
          <TouchableOpacity>
            <Text style={styles.changePhoto}>Change photo</Text>
          </TouchableOpacity>
          <View style={styles.nameField}>
            <Text style={styles.fieldLabel}>Display name</Text>
            <TextInput
              defaultValue="Alex Chen"
              style={styles.nameInput}
            />
          </View>
          <Text style={styles.email}>alex@stanford.edu</Text>
        </View>

        <View style={styles.menuList}>
          <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/(tabs)/my-shops')}>
            <Text style={styles.menuLabel}>My shops</Text>
            <Text style={styles.menuValue}>{SHOPS.length}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/(tabs)/my-items')}>
            <Text style={styles.menuLabel}>My Items</Text>
            <Text style={styles.menuValue}>{CART_ITEM_IDS.length + BOOKMARKED_ITEM_IDS.length}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.menuRow}>
            <Text style={styles.menuLabel}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 16 },
  title: { fontSize: 28, fontWeight: '700', color: '#111111' },
  avatarSection: { alignItems: 'center', gap: 8, paddingVertical: 12 },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#EDEDED' },
  changePhoto: { fontSize: 13, color: '#111111', textDecorationLine: 'underline' },
  nameField: { gap: 6, width: '100%' },
  fieldLabel: { fontSize: 13, fontWeight: '500', color: '#111111' },
  nameInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#111111',
  },
  email: { fontSize: 13, color: '#5C5C5C', alignSelf: 'flex-start' },
  menuList: { borderTopWidth: 1, borderTopColor: '#E0E0E0' },
  menuRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  menuLabel: { fontSize: 15, color: '#111111' },
  menuValue: { fontSize: 13, color: '#5C5C5C' },
});
