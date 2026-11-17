import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Linking, StyleSheet, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePublishedShops } from "../hooks/usePublishedShops";
import type { MapViewCommand } from "../lib/campus-map";
import { filterMapShops, groupShopPins, hasMapLocation, walkingDirectionsUrl, type LocatedShop } from "../lib/map-shops";
import { useAuth } from "../providers/AuthProvider";
import CampusMap from "./CampusMap";
import ShopCover from "./ShopCover";
import { ErrorMessage } from "./ui";

export default function LiveShopMap() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ shopId?: string | string[] }>();
  const requestedId = Array.isArray(params.shopId) ? params.shopId[0] : params.shopId;
  const { shops, isLoading, error, refresh, updatedAt } = usePublishedShops(user?.id);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [directionsError, setDirectionsError] = useState<string | null>(null);
  const [command, setCommand] = useState<MapViewCommand>({ sequence: 0, kind: "campus" });
  const didFit = useRef(false);
  const { height } = useWindowDimensions();
  const filtered = useMemo(() => filterMapShops(shops, query), [shops, query]);
  const located = useMemo(() => filtered.filter(hasMapLocation), [filtered]);
  const pins = useMemo(() => groupShopPins(located), [located]);
  const selected = located.find((s) => s.id === selectedId) ?? located.find((s) => s.user_id === user?.id) ?? located[0] ?? null;
  const sameSpot = selected ? pins.find((pin) => pin.shopIds.includes(selected.id))?.shopIds ?? [] : [];
  const ownMissingLocation = shops.find((s) => s.user_id === user?.id && !hasMapLocation(s));
  const requestedHasLocation = shops.some((s) => s.id === requestedId && hasMapLocation(s));

  const focusShop = useCallback((id: string) => {
    setSelectedId(id);
    setCommand((previous) => ({ sequence: previous.sequence + 1, kind: "shop", shopId: id }));
  }, []);
  function searchShops(value: string) {
    setQuery(value);
    setCommand((previous) => ({ sequence: previous.sequence + 1, kind: "fit" }));
  }
  // Refocus even when the owner opens the same shop's map link again later.
  // A stable boolean avoids recentering the map on every feed refresh.
  useFocusEffect(useCallback(() => {
    if (requestedId && requestedHasLocation) {
      didFit.current = true;
      setQuery("");
      focusShop(requestedId);
    }
  }, [requestedId, requestedHasLocation, focusShop]));
  useEffect(() => {
    if (!didFit.current && pins.length > 0) {
      didFit.current = true;
      setCommand((previous) => ({ sequence: previous.sequence + 1, kind: "fit" }));
    }
  }, [pins]);

  function openShop(id: string) { router.push({ pathname: "/shops/[id]", params: { id } }); }
  function directions(shop: LocatedShop) {
    setDirectionsError(null);
    void Linking.openURL(walkingDirectionsUrl(shop)).catch(() => setDirectionsError("Could not open walking directions. Try again."));
  }

  return <SafeAreaView style={styles.safe} edges={["top"]}>
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View style={styles.flex}><Text accessibilityRole="header" style={styles.title}>Campus shops</Text><Text accessibilityLiveRegion="polite" style={styles.caption}>{located.length} mapped {located.length === 1 ? "shop" : "shops"}{updatedAt ? ` · Updated ${updatedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}</Text></View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Refresh published shops" disabled={isLoading} onPress={refresh} style={styles.iconButton}>{isLoading ? <ActivityIndicator color="#111111" /> : <Ionicons name="refresh-outline" size={22} color="#111111" />}</TouchableOpacity>
      </View>
      <View style={styles.search}>
        <Ionicons name="search-outline" size={18} color="#5C5C5C" />
        <TextInput accessibilityLabel="Search published shops or pickup locations" placeholder="Search shops or pickup spots" placeholderTextColor="#767676" style={styles.input} value={query} onChangeText={searchShops} returnKeyType="search" />
        {query ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear shop search" onPress={() => searchShops("")} style={styles.clear}><Ionicons name="close-circle" size={20} color="#5C5C5C" /></TouchableOpacity> : null}
      </View>
    </View>
    <View style={[styles.map, { height: Math.max(220, Math.min(380, height * 0.37)) }]}>
      <CampusMap pins={pins} selectedId={selected?.id ?? null} command={command} onSelect={focusShop} />
      <View style={styles.mapControls}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Center map on Stanford campus" style={styles.control} onPress={() => setCommand((p) => ({ sequence: p.sequence + 1, kind: "campus" }))}><Text style={styles.controlText}>Stanford</Text></TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Show all shop pins" style={styles.control} onPress={() => setCommand((p) => ({ sequence: p.sequence + 1, kind: "fit" }))}><Text style={styles.controlText}>All pins</Text></TouchableOpacity>
      </View>
    </View>
    <FlatList
      data={filtered.filter((s) => s.id !== selected?.id)}
      keyExtractor={(shop) => shop.id}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      refreshing={isLoading}
      onRefresh={refresh}
      ListHeaderComponent={<View style={styles.listHeader}>
        <Text style={styles.caption}>Pins mark public pickup spots. Select a shop for walking directions.</Text>
        {error ? <ErrorMessage message={updatedAt ? `${error} Showing the last update.` : error} /> : null}
        {directionsError ? <ErrorMessage message={directionsError} /> : null}
        {ownMissingLocation ? <View style={styles.notice}><Text style={styles.caption}>Your published shop “{ownMissingLocation.name}” needs a public pickup spot with coordinates before it can have a pin.</Text><TouchableOpacity accessibilityRole="button" style={styles.textButton} onPress={() => router.push({ pathname: "/edit-shop", params: { id: ownMissingLocation.id } })}><Text style={styles.controlText}>Edit pickup location</Text></TouchableOpacity></View> : null}
        {selected ? <View style={styles.selectedCard}>
          {selected.cover_image_path ? <ShopCover path={selected.cover_image_path} name={selected.name} style={styles.cover} /> : null}
          <View style={styles.cardContent}>
            <Text style={styles.badge}>{selected.user_id === user?.id ? "Your published shop" : "Published shop"}</Text>
            <Text accessibilityRole="header" style={styles.shopName}>{selected.name}</Text>
            <Text style={styles.body}>{selected.pickup.label}</Text>
            <Text style={styles.caption}>{selected.pickup.address}</Text>
            {selected.pickup.instructions ? <Text style={styles.body}>{selected.pickup.instructions}</Text> : null}
            {sameSpot.length > 1 ? <View style={styles.sameSpot}><Text style={styles.caption}>{sameSpot.indexOf(selected.id) + 1} of {sameSpot.length} shops at this spot</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Next shop at this pickup spot" style={styles.textButton} onPress={() => focusShop(sameSpot[(sameSpot.indexOf(selected.id) + 1) % sameSpot.length])}><Text style={styles.controlText}>Next shop →</Text></TouchableOpacity></View> : null}
            <View style={styles.actions}>
              <TouchableOpacity accessibilityRole="button" style={styles.primary} onPress={() => directions(selected)}><Text style={styles.primaryText}>Walking directions</Text></TouchableOpacity>
              <TouchableOpacity accessibilityRole="button" style={styles.secondary} onPress={() => openShop(selected.id)}><Text style={styles.controlText}>Open shop</Text></TouchableOpacity>
            </View>
          </View>
        </View> : null}
        {filtered.length > (selected ? 1 : 0) ? <Text style={styles.sectionTitle}>Published shops</Text> : null}
      </View>}
      ListEmptyComponent={!selected && !isLoading ? <View style={styles.empty}><Ionicons name="storefront-outline" size={28} color="#767676" /><Text style={styles.shopName}>{query ? "No matching shops" : shops.length ? "No pickup pins yet" : "No published shops yet"}</Text><Text style={styles.caption}>{query ? "Try another shop name or pickup spot." : "Published shops with public pickup locations will appear here."}</Text></View> : undefined}
      renderItem={({ item: shop }) => <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`${shop.name}${shop.user_id === user?.id ? ", your shop" : ""}, ${hasMapLocation(shop) ? shop.pickup.label : "pickup not mapped"}`}
        onPress={() => hasMapLocation(shop) ? focusShop(shop.id) : openShop(shop.id)}
        style={styles.row}
      ><Ionicons name={hasMapLocation(shop) ? "location-outline" : "storefront-outline"} size={24} color="#087F5B" /><View style={styles.flex}><Text style={styles.rowName}>{shop.name}</Text><Text style={styles.caption}>{hasMapLocation(shop) ? shop.pickup.label : "Pickup spot not mapped yet"}{shop.user_id === user?.id ? " · Your shop" : ""}</Text></View><Ionicons name="chevron-forward" size={18} color="#767676" /></TouchableOpacity>}
    />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" }, flex: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 10 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 25, fontWeight: "700", color: "#111111" },
  caption: { color: "#5C5C5C", fontSize: 13, lineHeight: 19 },
  iconButton: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  search: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: "#CFCFCF", borderRadius: 10, paddingLeft: 12 },
  input: { flex: 1, minHeight: 44, color: "#111111", fontSize: 15 }, clear: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  map: { backgroundColor: "#EDF0E9" },
  mapControls: { position: "absolute", top: 10, left: 10, flexDirection: "row", gap: 8 },
  control: { backgroundColor: "#FFFFFFF2", borderRadius: 9, minHeight: 44, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#DADADA" },
  controlText: { color: "#111111", fontSize: 14, fontWeight: "600" },
  list: { padding: 16, paddingBottom: 24, gap: 10 }, listHeader: { gap: 12 },
  notice: { padding: 12, borderRadius: 10, backgroundColor: "#FFF7E8" },
  textButton: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  selectedCard: { borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: "#B8DBCE", backgroundColor: "#FFFFFF" },
  cover: { height: 100 }, cardContent: { padding: 14, gap: 7 },
  badge: { color: "#087F5B", fontSize: 12, fontWeight: "700" },
  shopName: { fontSize: 18, fontWeight: "600", color: "#111111" }, body: { fontSize: 14, lineHeight: 20, color: "#3D3D3D" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  primary: { flexGrow: 1, minHeight: 48, paddingHorizontal: 12, borderRadius: 10, backgroundColor: "#111111", alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  secondary: { minHeight: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: "#CFCFCF", borderRadius: 10, alignItems: "center", justifyContent: "center" },
  sameSpot: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: "#111111", fontSize: 16, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderWidth: 1, borderColor: "#E0E0E0", borderRadius: 10, minHeight: 72 },
  rowName: { fontSize: 15, fontWeight: "600", color: "#111111" },
  empty: { alignItems: "center", padding: 20, gap: 8, backgroundColor: "#F7F7F7", borderRadius: 12 },
});
