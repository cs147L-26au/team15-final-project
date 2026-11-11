import { ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

const THEMES = ['#E6DCCB', '#D5E3DA', '#DCDDEC', '#EED8D2', '#E3E3E3'];

export default function CreateShopScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.navBar}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.navCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.navTitle}>New shop</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.navSave}>Save</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.coverPhotoBtn}>
          <Text style={styles.coverPhotoText}>+ Add cover photo</Text>
        </TouchableOpacity>

        <View style={styles.field}>
          <Text style={styles.label}>Shop name</Text>
          <TextInput
            placeholder="e.g. Moving-out sale"
            placeholderTextColor="#A8A8A8"
            style={styles.input}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            placeholder="What you are selling and why"
            placeholderTextColor="#A8A8A8"
            style={styles.textarea}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Theme</Text>
          <View style={styles.themeRow}>
            {THEMES.map((color, i) => (
              <TouchableOpacity
                key={color}
                style={[
                  styles.themeBtn,
                  { backgroundColor: color },
                  i === 0 && styles.themeBtnSelected,
                ]}
              />
            ))}
          </View>
        </View>

        <TouchableOpacity style={styles.pickupRow} onPress={() => router.push('/pickup-location')}>
          <Ionicons name="location-outline" size={20} color="#111111" />
          <View style={styles.pickupInfo}>
            <Text style={styles.pickupTitle}>Pickup location</Text>
            <Text style={styles.pickupSub}>Choose a public place</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#5C5C5C" />
        </TouchableOpacity>

        <View style={styles.field}>
          <Text style={styles.label}>Payment handles (optional)</Text>
          <View style={styles.paymentRow}>
            <View style={styles.paymentField}>
              <Text style={styles.paymentLabel}>Venmo</Text>
              <TextInput placeholder="@" style={styles.paymentInput} placeholderTextColor="#A8A8A8" />
            </View>
            <View style={styles.paymentField}>
              <Text style={styles.paymentLabel}>Zelle</Text>
              <TextInput style={styles.paymentInput} placeholderTextColor="#A8A8A8" />
            </View>
            <View style={styles.paymentField}>
              <Text style={styles.paymentLabel}>Cash App</Text>
              <TextInput placeholder="$" style={styles.paymentInput} placeholderTextColor="#A8A8A8" />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 14 },
  navBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 44 },
  navCancel: { fontSize: 15, color: '#111111' },
  navTitle: { fontSize: 17, fontWeight: '600', color: '#111111' },
  navSave: { fontSize: 15, fontWeight: '600', color: '#111111' },
  coverPhotoBtn: {
    height: 100,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#A8A8A8',
    borderRadius: 12,
    backgroundColor: '#F7F7F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverPhotoText: { fontSize: 14, color: '#3D3D3D' },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '500', color: '#111111' },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#111111',
  },
  textarea: {
    height: 72,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    fontSize: 15,
    color: '#111111',
    textAlignVertical: 'top',
  },
  themeRow: { flexDirection: 'row', gap: 12 },
  themeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#CFCFCF',
  },
  themeBtnSelected: { borderWidth: 3, borderColor: '#111111' },
  pickupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 56,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 10,
  },
  pickupInfo: { flex: 1 },
  pickupTitle: { fontSize: 15, fontWeight: '500', color: '#111111' },
  pickupSub: { fontSize: 12, color: '#5C5C5C' },
  paymentRow: { flexDirection: 'row', gap: 8 },
  paymentField: { flex: 1, gap: 4 },
  paymentLabel: { fontSize: 12, color: '#3D3D3D' },
  paymentInput: {
    height: 40,
    borderWidth: 1,
    borderColor: '#CFCFCF',
    borderRadius: 8,
    paddingHorizontal: 8,
    fontSize: 14,
    color: '#111111',
    minWidth: 0,
  },
});
