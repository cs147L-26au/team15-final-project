import { Ionicons } from "@expo/vector-icons";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "./Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import { searchPickupLocations, type PickupPlace, type PickupSelection } from "../lib/maptiler";
import { PickupArt } from "./illustrations/EmptyArt";
import { Button, ErrorMessage } from "./ui";
import { KeyboardDoneBar } from "./KeyboardDoneBar";
import { type Colors, typography } from "../theme";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

type Props = {
  initialSelection: PickupSelection | null;
  onCancel: () => void;
  onSelect: (selection: PickupSelection) => void;
};

export default function PickupLocationPicker({ initialSelection, onCancel, onSelect }: Props) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickupPlace[]>([]);
  const [selected, setSelected] = useState<PickupPlace | null>(initialSelection);
  const [instructions, setInstructions] = useState(initialSelection?.instructions ?? "");
  const [searchedQuery, setSearchedQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(() => Keyboard.isVisible());
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setKeyboardOpen(true));
    // Keep the confirmation out of the keyboard's path until it finishes closing.
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  useEffect(() => () => {
    request.current?.abort();
    request.current = null;
  }, []);

  function changeQuery(value: string) {
    request.current?.abort();
    request.current = null;
    setQuery(value);
    setResults([]);
    setSearchedQuery("");
    setIsSearching(false);
    setError(null);
  }

  async function search() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    Keyboard.dismiss();
    setError(null);
    setResults([]);
    setSearchedQuery("");
    setIsSearching(true);
    const timeout = setTimeout(() => {
      if (request.current !== controller) return;
      controller.abort();
      request.current = null;
      setError("Search took too long. Check your connection and try again.");
      setIsSearching(false);
    }, 15000);
    try {
      const places = await searchPickupLocations(query, controller.signal);
      if (request.current !== controller || controller.signal.aborted) return;
      setResults(places);
      setSearchedQuery(query.trim());
    } catch (failure) {
      if (request.current !== controller || controller.signal.aborted) return;
      setError(failure instanceof Error ? failure.message : "Unable to search. Try again.");
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setIsSearching(false);
      }
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.nav}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Cancel location selection" onPress={onCancel} style={styles.cancel}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
            <Text style={styles.body}>Cancel</Text>
          </TouchableOpacity>
          <Text accessibilityRole="header" style={styles.title}>Pickup location</Text>
        </View>
        <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <View style={styles.searchRow}>
            <TextInput
              inputAccessoryViewID="pickup-keyboard"
              accessibilityLabel="Search pickup locations"
              autoCapitalize="words"
              maxLength={160}
              onChangeText={changeQuery}
              onFocus={() => scroll.current?.scrollTo({ y: 0, animated: false })}
              onSubmitEditing={() => { if (!isSearching) void search(); }}
              placeholder="e.g. Green Library Stanford"
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              style={[styles.input, styles.flex]}
              value={query}
            />
            <Button
              accessibilityHint="Searches pickup locations"
              disabled={isSearching || query.trim().length < 2}
              onPress={() => void search()}
              size="compact"
            >
              Search
            </Button>
          </View>
          {!keyboardOpen && !selected && results.length === 0 && !searchedQuery && !isSearching ? (
            <View style={styles.intro}>
              <PickupArt width={150} />
              <Text style={styles.introText}>Choose a busy, public place to meet buyers. Search favors spots near Stanford.</Text>
            </View>
          ) : null}
          {isSearching ? <View style={styles.status} accessibilityLiveRegion="polite"><ActivityIndicator color={colors.text} /><Text style={styles.body}>Searching locations…</Text></View> : null}
          {error ? <ErrorMessage message={error} /> : null}
          {searchedQuery ? <Text accessibilityLiveRegion="polite" style={styles.hint}>{results.length ? `${results.length} results for “${searchedQuery}”` : `No locations found for “${searchedQuery}”. Try a full place name or street address.`}</Text> : null}
          {results.map((place) => (
            <TouchableOpacity
              accessibilityRole="radio"
              accessibilityState={{ checked: selected?.id === place.id }}
              accessibilityLabel={`${place.name}, ${place.address}`}
              key={place.id}
              onPress={() => setSelected(place)}
              style={[styles.result, selected?.id === place.id && styles.active]}
            >
              <View style={[styles.pin, selected?.id === place.id && styles.pinActive]}>
                <Ionicons name="location" size={18} color={selected?.id === place.id ? colors.onFill : colors.success} />
              </View>
              <View style={styles.flex}><Text style={styles.placeName}>{place.name}</Text><Text style={styles.hint}>{place.address}</Text></View>
              <Ionicons
                name={selected?.id === place.id ? "radio-button-on" : "radio-button-off"}
                size={22}
                color={selected?.id === place.id ? colors.text : colors.textMuted}
              />
            </TouchableOpacity>
          ))}
          {selected ? (
            <View accessible style={styles.selection}>
              <View style={[styles.pin, styles.pinActive]}>
                <Ionicons name="location" size={18} color={colors.onFill} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.label}>Pickup spot</Text>
                <Text style={styles.placeName}>{selected.name}</Text>
                <Text style={styles.hint}>{selected.address}</Text>
              </View>
            </View>
          ) : null}
          <Text style={styles.fieldLabel}>Pickup instructions <Text style={styles.hint}>optional</Text></Text>
          <TextInput
            inputAccessoryViewID="pickup-keyboard"
            accessibilityLabel="Pickup instructions"
            maxLength={500}
            multiline
            onChangeText={setInstructions}
            placeholder="e.g. Meet at the main entrance"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, styles.instructions]}
            value={instructions}
          />
          <TouchableOpacity accessibilityRole="link" onPress={() => { void Linking.openURL("https://www.maptiler.com/copyright/").catch(() => setError("Could not open attribution. Try again later.")); }} style={styles.attribution}>
            <Text style={styles.hint}>Search © MapTiler © OpenStreetMap contributors</Text>
          </TouchableOpacity>
        </ScrollView>
        {!keyboardOpen ? <View style={styles.footer}>
          <Button disabled={!selected} onPress={() => { if (selected) onSelect({ ...selected, instructions: instructions.trim() }); }}>
            Use this location
          </Button>
          <Text style={styles.hint}>Your pickup spot is saved when you save the listing.</Text>
        </View> : null}
        <KeyboardDoneBar nativeID="pickup-keyboard" placement="inline" />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  nav: { paddingHorizontal: 20, paddingVertical: 8, gap: 6 },
  cancel: { minHeight: 44, flexDirection: "row", alignItems: "center", alignSelf: "flex-start" },
  title: { ...typography.title, color: colors.text },
  content: { padding: 20, paddingTop: 8, gap: 14 },
  intro: { alignItems: "center", gap: 10, paddingVertical: 12 },
  introText: { ...typography.body, color: colors.textSecondary, maxWidth: 300, textAlign: "center" },
  body: { color: colors.textBody, fontSize: 15, lineHeight: 22 },
  hint: { ...typography.caption, color: colors.textSecondary },
  label: { ...typography.label, color: colors.textSecondary },
  fieldLabel: { color: colors.text, fontSize: 13, fontWeight: "600", marginTop: 6 },
  searchRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: { color: colors.text, fontSize: 15, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, minHeight: 48, paddingHorizontal: 12 },
  status: { flexDirection: "row", gap: 10, alignItems: "center" },
  result: {
    flexDirection: "row",
    gap: 12,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    minHeight: 64,
    paddingVertical: 8,
  },
  active: {},
  pin: {
    alignItems: "center",
    backgroundColor: colors.successSurface,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  pinActive: { backgroundColor: colors.successFill },
  placeName: { ...typography.bodyStrong, color: colors.text },
  selection: { alignItems: "center", backgroundColor: colors.surfaceMuted, borderRadius: 12, flexDirection: "row", gap: 12, padding: 14 },
  instructions: { minHeight: 80, paddingTop: 12, textAlignVertical: "top" },
  attribution: { minHeight: 44, justifyContent: "center" },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, padding: 16, gap: 8 },
});
