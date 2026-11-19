import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { usePickupSpots } from "../hooks/usePickupSpots";
import { resultsAnnouncement } from "../lib/accessibility";
import type { MapViewCommand } from "../lib/campus-map";
import { formatListingPrice, signImagePaths } from "../lib/collections";
import { filterSpots, groupSpotPins, type PickupSpot, walkingDirectionsUrl } from "../lib/pickup-spots";
import { supabase } from "../lib/supabase";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useAuth } from "../providers/AuthProvider";
import CampusMap from "./CampusMap";
import StatusPill from "./StatusPill";
import { ErrorMessage } from "./ui";

const itemsLabel = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;

/** Map of public pickup spots; pick one to see what's for sale there. */
export default function LivePickupMap() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ spotId?: string | string[] }>();
  const requestedId = Array.isArray(params.spotId) ? params.spotId[0] : params.spotId;
  const { spots, isLoading, error, refresh, updatedAt } = usePickupSpots(user?.id);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [directionsError, setDirectionsError] = useState<string | null>(null);
  const [command, setCommand] = useState<MapViewCommand>({ sequence: 0, kind: "campus" });
  const [thumbs, setThumbs] = useState<Map<string, string>>(new Map());
  const didFit = useRef(false);
  const { height } = useWindowDimensions();

  const filtered = useMemo(() => filterSpots(spots, query), [spots, query]);
  const pins = useMemo(() => groupSpotPins(filtered), [filtered]);
  const selected = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;
  const sameSpot = selected ? pins.find((pin) => pin.spotIds.includes(selected.id))?.spotIds ?? [] : [];
  const totalItems = filtered.reduce((sum, spot) => sum + spot.listings.length, 0);
  const requestedExists = spots.some((s) => s.id === requestedId);
  const { announce } = useAccessibility();

  // Spoken result count once typing pauses.
  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(() => announce(resultsAnnouncement(filtered.length, "pickup spot")), 900);
    return () => clearTimeout(timer);
  }, [announce, query, filtered.length]);

  const focusSpot = useCallback((id: string) => {
    setSelectedId(id);
    setCommand((previous) => ({ sequence: previous.sequence + 1, kind: "spot", spotId: id }));
  }, []);

  function search(value: string) {
    setQuery(value);
    setCommand((previous) => ({ sequence: previous.sequence + 1, kind: "fit" }));
  }

  // Opened from a listing's pickup spot: focus it.
  useFocusEffect(useCallback(() => {
    if (requestedId && requestedExists) {
      didFit.current = true;
      setQuery("");
      focusSpot(requestedId);
    }
  }, [requestedId, requestedExists, focusSpot]));

  useEffect(() => {
    if (!didFit.current && pins.length > 0) {
      didFit.current = true;
      setCommand((previous) => ({ sequence: previous.sequence + 1, kind: "fit" }));
    }
  }, [pins]);

  // Photos for the selected spot's items.
  const selectedPaths = selected?.listings.map((l) => l.imagePath).join("|") ?? "";
  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    void signImagePaths(supabase, selected.listings.map((l) => l.imagePath)).then((urls) => {
      if (!cancelled) setThumbs(urls);
    });
    return () => {
      cancelled = true;
    };
    // Re-sign only when the set of photos changes, not on every feed refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPaths]);

  function directions(spot: PickupSpot) {
    setDirectionsError(null);
    void Linking.openURL(walkingDirectionsUrl(spot)).catch(() =>
      setDirectionsError("Could not open walking directions. Try again."),
    );
  }

  const others = filtered.filter((s) => s.id !== selected?.id);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.flex}>
            <Text accessibilityRole="header" style={styles.title}>Pickup spots</Text>
            <Text accessibilityLiveRegion="polite" style={styles.caption}>
              {filtered.length} {filtered.length === 1 ? "spot" : "spots"} · {itemsLabel(totalItems)} for sale
              {updatedAt ? ` · Updated ${updatedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityLabel="Refresh pickup spots"
            accessibilityRole="button"
            disabled={isLoading}
            onPress={refresh}
            style={styles.iconButton}
          >
            {isLoading ? <ActivityIndicator color="#111111" /> : <Ionicons color="#111111" name="refresh-outline" size={22} />}
          </TouchableOpacity>
        </View>
        <View style={styles.search}>
          <Ionicons color="#5C5C5C" name="search-outline" size={18} />
          <TextInput
            accessibilityLabel="Search items or pickup spots"
            onChangeText={search}
            placeholder="Search items or pickup spots"
            placeholderTextColor="#767676"
            returnKeyType="search"
            style={styles.input}
            value={query}
          />
          {query ? (
            <TouchableOpacity
              accessibilityLabel="Clear search"
              accessibilityRole="button"
              onPress={() => search("")}
              style={styles.clear}
            >
              <Ionicons color="#5C5C5C" name="close-circle" size={20} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <View style={[styles.map, { height: Math.max(220, Math.min(380, height * 0.37)) }]}>
        <CampusMap command={command} onSelect={focusSpot} pins={pins} selectedId={selected?.id ?? null} />
        <View style={styles.mapControls}>
          <TouchableOpacity
            accessibilityLabel="Center map on Stanford campus"
            accessibilityRole="button"
            onPress={() => setCommand((p) => ({ sequence: p.sequence + 1, kind: "campus" }))}
            style={styles.control}
          >
            <Text style={styles.controlText}>Stanford</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityLabel="Show all pickup spots"
            accessibilityRole="button"
            onPress={() => setCommand((p) => ({ sequence: p.sequence + 1, kind: "fit" }))}
            style={styles.control}
          >
            <Text style={styles.controlText}>All spots</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        contentContainerStyle={styles.list}
        data={others}
        keyExtractor={(spot) => spot.id}
        keyboardShouldPersistTaps="handled"
        onRefresh={refresh}
        refreshing={isLoading}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            {error ? <ErrorMessage message={updatedAt ? `${error} Showing the last update.` : error} /> : null}
            {directionsError ? <ErrorMessage message={directionsError} /> : null}

            {selected ? (
              <View style={styles.selectedCard}>
                <View style={styles.cardContent}>
                  <Text style={styles.badge}>{itemsLabel(selected.listings.length)} available here</Text>
                  <Text accessibilityRole="header" style={styles.spotName}>{selected.label}</Text>
                  <Text style={styles.caption}>{selected.address}</Text>
                  {selected.instructions ? <Text style={styles.body}>“{selected.instructions}”</Text> : null}
                  {sameSpot.length > 1 ? (
                    <TouchableOpacity
                      accessibilityLabel="Next pickup spot at this location"
                      accessibilityRole="button"
                      onPress={() => focusSpot(sameSpot[(sameSpot.indexOf(selected.id) + 1) % sameSpot.length])}
                      style={styles.textButton}
                    >
                      <Text style={styles.controlText}>
                        {sameSpot.indexOf(selected.id) + 1} of {sameSpot.length} spots here · Next →
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity accessibilityRole="button" onPress={() => directions(selected)} style={styles.primary}>
                    <Ionicons color="#FFFFFF" name="walk-outline" size={18} />
                    <Text style={styles.primaryText}>Walking directions</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.items}>
                  {selected.listings.map((listing) => {
                    const thumb = listing.imagePath ? thumbs.get(listing.imagePath) : undefined;
                    return (
                      <TouchableOpacity
                        key={listing.id}
                        accessibilityLabel={`${listing.name}, ${formatListingPrice(listing.priceCents)}${listing.status === "reserved" ? ", reserved" : ""}${listing.sellerId === user?.id ? ", your listing" : ""}`}
                        accessibilityRole="button"
                        onPress={() => router.push({ pathname: "/item-detail", params: { id: listing.id } })}
                        style={styles.itemRow}
                      >
                        {thumb ? (
                          <Image source={{ uri: thumb }} style={styles.thumb} />
                        ) : (
                          <View style={[styles.thumb, styles.thumbEmpty]}>
                            <Ionicons color="#767676" name="image-outline" size={18} />
                          </View>
                        )}
                        <View style={styles.flex}>
                          <Text numberOfLines={1} style={styles.itemName}>{listing.name}</Text>
                          <View style={styles.itemMeta}>
                            <Text style={styles.itemPrice}>{formatListingPrice(listing.priceCents)}</Text>
                            {listing.status === "reserved" ? <StatusPill status="Reserved" /> : null}
                            {listing.sellerId === user?.id ? <Text style={styles.caption}>Yours</Text> : null}
                          </View>
                        </View>
                        <Ionicons color="#767676" name="chevron-forward" size={18} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ) : null}

            {others.length > 0 ? <Text style={styles.sectionTitle}>More pickup spots</Text> : null}
          </View>
        }
        ListEmptyComponent={
          !selected && !isLoading ? (
            <View style={styles.empty}>
              <Ionicons color="#767676" name="location-outline" size={28} />
              <Text style={styles.spotName}>{query ? "No matching spots" : "No pickup spots yet"}</Text>
              <Text style={styles.emptyText}>
                {query
                  ? "Try another item or place name."
                  : "When sellers add a pickup spot to a listing, it shows up here."}
              </Text>
            </View>
          ) : undefined
        }
        renderItem={({ item: spot }) => (
          <TouchableOpacity
            accessibilityLabel={`${spot.label}, ${itemsLabel(spot.listings.length)}`}
            accessibilityRole="button"
            onPress={() => focusSpot(spot.id)}
            style={styles.row}
          >
            <Ionicons color="#087F5B" name="location-outline" size={24} />
            <View style={styles.flex}>
              <Text style={styles.rowName}>{spot.label}</Text>
              <Text numberOfLines={1} style={styles.caption}>
                {itemsLabel(spot.listings.length)} · {spot.address}
              </Text>
            </View>
            <Ionicons color="#767676" name="chevron-forward" size={18} />
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 10 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 25, fontWeight: "700", color: "#111111" },
  caption: { color: "#5C5C5C", fontSize: 13, lineHeight: 19 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#CFCFCF",
    borderRadius: 10,
    paddingLeft: 12,
  },
  input: { flex: 1, minHeight: 44, color: "#111111", fontSize: 15 },
  clear: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  map: { backgroundColor: "#EDF0E9" },
  mapControls: { position: "absolute", top: 10, left: 10, flexDirection: "row", gap: 8 },
  control: {
    backgroundColor: "#FFFFFFF2",
    borderRadius: 9,
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#DADADA",
  },
  controlText: { color: "#111111", fontSize: 14, fontWeight: "600" },
  list: { padding: 16, paddingBottom: 24, gap: 10 },
  listHeader: { gap: 12 },
  textButton: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  selectedCard: { borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: "#B8DBCE", backgroundColor: "#FFFFFF" },
  cardContent: { padding: 14, gap: 6 },
  badge: { color: "#087F5B", fontSize: 12, fontWeight: "700" },
  spotName: { fontSize: 18, fontWeight: "600", color: "#111111" },
  body: { fontSize: 14, lineHeight: 20, color: "#3D3D3D", fontStyle: "italic" },
  primary: {
    alignItems: "center",
    backgroundColor: "#111111",
    borderRadius: 10,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    marginTop: 6,
    minHeight: 48,
  },
  primaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  items: { borderTopWidth: 1, borderTopColor: "#E6E6E6" },
  itemRow: {
    alignItems: "center",
    borderBottomColor: "#EFEFEF",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  thumb: { width: 48, height: 48, borderRadius: 8, backgroundColor: "#EDEDED" },
  thumbEmpty: { alignItems: "center", justifyContent: "center", backgroundColor: "#F4F3F0" },
  itemName: { fontSize: 15, fontWeight: "600", color: "#111111" },
  itemMeta: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  itemPrice: { fontSize: 14, color: "#3D3D3D" },
  sectionTitle: { color: "#111111", fontSize: 16, fontWeight: "600" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 10,
    minHeight: 72,
  },
  rowName: { fontSize: 15, fontWeight: "600", color: "#111111" },
  empty: { alignItems: "center", padding: 20, gap: 8, backgroundColor: "#F7F7F7", borderRadius: 12 },
  emptyText: { color: "#5C5C5C", fontSize: 13, lineHeight: 19, textAlign: "center" },
});
