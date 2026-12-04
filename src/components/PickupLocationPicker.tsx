import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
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
import { ErrorMessage } from "./ui";
import { KeyboardDoneBar } from "./KeyboardDoneBar";
import { type Colors } from "../theme";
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
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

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
        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <Text style={styles.body}>Choose a public place to meet buyers. Search favors locations near Stanford.</Text>
          <View style={styles.searchRow}>
            <TextInput
              inputAccessoryViewID="pickup-keyboard"
              accessibilityLabel="Search pickup locations"
              autoCapitalize="words"
              maxLength={160}
              onChangeText={changeQuery}
              onSubmitEditing={() => { if (!isSearching) void search(); }}
              placeholder="e.g. Green Library Stanford"
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              style={[styles.input, styles.flex]}
              value={query}
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Search locations"
              accessibilityState={{ disabled: isSearching || query.trim().length < 2 }}
              disabled={isSearching || query.trim().length < 2}
              onPress={() => void search()}
              style={[styles.searchButton, (isSearching || query.trim().length < 2) && styles.disabled]}
            >
              <Text style={styles.buttonText}>Search</Text>
            </TouchableOpacity>
          </View>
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
              <Ionicons name="location-outline" size={22} color={colors.text} />
              <View style={styles.flex}><Text style={styles.placeName}>{place.name}</Text><Text style={styles.hint}>{place.address}</Text></View>
              {selected?.id === place.id ? <Ionicons name="checkmark-circle" size={22} color={colors.text} /> : null}
            </TouchableOpacity>
          ))}
          {selected ? (
            <View style={styles.selection}>
              <Text style={styles.placeName}>Selected pickup location</Text>
              <Text style={styles.body}>{selected.name}</Text>
              <Text style={styles.hint}>{selected.address}</Text>
              <Text style={styles.hint}>{selected.latitude.toFixed(5)}, {selected.longitude.toFixed(5)}</Text>
            </View>
          ) : null}
          <Text style={styles.placeName}>Pickup instructions (optional)</Text>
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
        <View style={styles.footer}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ disabled: !selected }}
            disabled={!selected}
            onPress={() => { if (selected) onSelect({ ...selected, instructions: instructions.trim() }); }}
            style={[styles.useButton, !selected && styles.disabled]}
          ><Text style={styles.buttonText}>Use this location</Text></TouchableOpacity>
          <Text style={styles.hint}>Your pickup spot is saved when you save the listing.</Text>
        </View>
      </KeyboardAvoidingView>
      <KeyboardDoneBar nativeID="pickup-keyboard" />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  nav: { paddingHorizontal: 20, paddingVertical: 8, gap: 10 },
  cancel: { minHeight: 44, flexDirection: "row", alignItems: "center", alignSelf: "flex-start" },
  title: { color: colors.text, fontSize: 28, fontWeight: "700" },
  content: { padding: 20, gap: 14 },
  body: { color: colors.textBody, fontSize: 15, lineHeight: 22 },
  hint: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  searchRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  input: { color: colors.text, fontSize: 15, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12, minHeight: 48, paddingHorizontal: 12 },
  searchButton: { minHeight: 48, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center" },
  buttonText: { color: colors.onInk, fontSize: 15, fontWeight: "600" },
  status: { flexDirection: "row", gap: 10, alignItems: "center" },
  result: { flexDirection: "row", gap: 10, padding: 14, borderWidth: 1, borderColor: colors.border, borderRadius: 12, alignItems: "center", minHeight: 64 },
  active: { borderColor: colors.ink, backgroundColor: colors.surfaceMuted },
  placeName: { color: colors.text, fontSize: 15, fontWeight: "600" },
  selection: { backgroundColor: colors.surfaceMuted, borderRadius: 12, padding: 14, gap: 6 },
  instructions: { minHeight: 80, paddingTop: 12, textAlignVertical: "top" },
  attribution: { minHeight: 44, justifyContent: "center" },
  footer: { borderTopWidth: 1, borderTopColor: colors.border, padding: 16, gap: 8 },
  useButton: { backgroundColor: colors.ink, minHeight: 50, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.45 },
});
