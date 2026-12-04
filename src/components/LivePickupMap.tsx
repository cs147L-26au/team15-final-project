import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  LayoutAnimation,
  Linking,
  PanResponder,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { Text, TextInput } from "./Typography";
import { SafeAreaView } from "react-native-safe-area-context";

import { usePickupSpots } from "../hooks/usePickupSpots";
import { previewPickupSpots } from "../lib/preview-data";
import { resultsAnnouncement } from "../lib/accessibility";
import type { MapViewCommand } from "../lib/campus-map";
import { formatListingPrice, signImagePaths } from "../lib/collections";
import { filterSpots, groupSpotPins, type PickupSpot, walkingDirectionsUrl } from "../lib/pickup-spots";
import { supabase } from "../lib/supabase";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useAuth } from "../providers/AuthProvider";
import { type Colors, fontSize, radius } from "../theme";
import CampusMap from "./CampusMap";
import GuestPreviewBanner from "./GuestPreviewBanner";
import SelliHeader from "./SelliHeader";
import StatusPill from "./StatusPill";
import { Button, ErrorMessage } from "./ui";
import { KeyboardDoneBar } from "./KeyboardDoneBar";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

const PREVIEW_SPOTS = previewPickupSpots();

const itemsLabel = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;

/** Map of public pickup spots; pick one to see what's for sale there. */
export default function LivePickupMap() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  // Guest preview: the same map, with sample pickup spots.
  const isPreview = !user && isGuest;
  const params = useLocalSearchParams<{ spotId?: string | string[] }>();
  const requestedId = Array.isArray(params.spotId) ? params.spotId[0] : params.spotId;
  const live = usePickupSpots(user?.id);
  const spots = isPreview ? PREVIEW_SPOTS : live.spots;
  const isLoading = isPreview ? false : live.isLoading;
  const { error, refresh, updatedAt } = live;
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [directionsError, setDirectionsError] = useState<string | null>(null);
  const [command, setCommand] = useState<MapViewCommand>({ sequence: 0, kind: "campus" });
  const [thumbs, setThumbs] = useState<Map<string, string>>(new Map());
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { announce, reduceMotion } = useAccessibility();

  const setSheetOpen = useCallback(
    (open: boolean) => {
      if (!reduceMotion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setIsSheetOpen(open);
    },
    [reduceMotion],
  );

  // Drag the bar up to open the list and down to close it. Taps still toggle.
  const dragHandlers = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderRelease: (_, g) => {
          if (g.dy < -24 || g.vy < -0.3) setSheetOpen(true);
          else if (g.dy > 24 || g.vy > 0.3) setSheetOpen(false);
        },
      }).panHandlers,
    [setSheetOpen],
  );
  const didFit = useRef(false);
  const { height } = useWindowDimensions();

  const filtered = useMemo(() => filterSpots(spots, query), [spots, query]);
  const pins = useMemo(() => groupSpotPins(filtered), [filtered]);
  const selected = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;
  const sameSpot = selected ? pins.find((pin) => pin.spotIds.includes(selected.id))?.spotIds ?? [] : [];
  const totalItems = filtered.reduce((sum, spot) => sum + spot.listings.length, 0);
  const requestedExists = spots.some((s) => s.id === requestedId);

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
  const summary = `${filtered.length} ${filtered.length === 1 ? "spot" : "spots"} · ${itemsLabel(totalItems)} for sale`;

  const itemRows = selected
    ? selected.listings.map((listing) => {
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
                <Ionicons color={colors.textMuted} name="image-outline" size={18} />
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
            <Ionicons color={colors.textMuted} name="chevron-forward" size={18} />
          </TouchableOpacity>
        );
      })
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <SelliHeader />
        <GuestPreviewBanner />
      </View>

      {/* The map fills everything below the Selli header; search, controls and spot details float on it. */}
      <View style={styles.mapArea}>
        <CampusMap command={command} onSelect={(id) => { focusSpot(id); setSheetOpen(true); }} pins={pins} selectedId={selected?.id ?? null} />

        <View pointerEvents="box-none" style={styles.topOverlay}>
          <View style={styles.searchRow}>
            <View style={styles.search}>
              <Ionicons color={colors.textSecondary} name="search-outline" size={18} />
              <TextInput
                inputAccessoryViewID="map-keyboard"
                accessibilityLabel="Search items or pickup spots"
                onChangeText={search}
                placeholder="Search items or pickup spots"
                placeholderTextColor={colors.textMuted}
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
                  <Ionicons color={colors.textSecondary} name="close-circle" size={20} />
                </TouchableOpacity>
              ) : null}
            </View>
            <TouchableOpacity
              accessibilityLabel="Refresh pickup spots"
              accessibilityRole="button"
              disabled={isLoading || isPreview}
              onPress={refresh}
              style={styles.floatingButton}
            >
              {isLoading ? <ActivityIndicator color={colors.text} /> : <Ionicons color={colors.text} name="refresh-outline" size={20} />}
            </TouchableOpacity>
          </View>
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

        {/* Spot details: a short card over the map, opened up into a list on request. */}
        <View style={styles.sheet}>
          <TouchableOpacity
            {...dragHandlers}
            accessibilityHint={isSheetOpen ? "Shows more of the map" : "Shows pickup spots and what's for sale there"}
            accessibilityLabel={isSheetOpen ? "Hide list" : "Show list"}
            accessibilityRole="button"
            accessibilityState={{ expanded: isSheetOpen }}
            onPress={() => setSheetOpen(!isSheetOpen)}
            style={styles.sheetToggle}
          >
            <View style={styles.handle} />
            <View style={styles.sheetToggleRow}>
              <Text accessibilityLiveRegion="polite" numberOfLines={1} style={[styles.caption, styles.flex]}>
                {summary}
              </Text>
              <Text style={styles.toggleText}>{isSheetOpen ? "Hide list" : "Show list"}</Text>
              <Ionicons color={colors.text} name={isSheetOpen ? "chevron-down" : "chevron-up"} size={16} />
            </View>
          </TouchableOpacity>

          {/* Closed, the sheet is just its bar; drag it up (or tap) to see spots and items. */}
          {isSheetOpen ? (
          <ScrollView
            bounces={false}
            contentContainerStyle={styles.sheetContent}
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: height * 0.55 }}
          >
            {error ? <ErrorMessage message={updatedAt ? `${error} Showing the last update.` : error} /> : null}
            {directionsError ? <ErrorMessage message={directionsError} /> : null}

            {selected ? (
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
                <Button icon="walk-outline" onPress={() => directions(selected)} style={styles.directions}>
                  Walking directions
                </Button>
              </View>
            ) : !isLoading ? (
              <View style={styles.empty}>
                <Text style={styles.spotName}>{query ? "No matching spots" : "No pickup spots yet"}</Text>
                <Text style={styles.emptyText}>
                  {query
                    ? "Try another item or place name."
                    : "When sellers add a pickup spot to a listing, it shows up here."}
                </Text>
              </View>
            ) : null}

            {(
              <>
                {itemRows && itemRows.length > 0 ? <View style={styles.items}>{itemRows}</View> : null}
                {others.length > 0 ? (
                  <Text accessibilityRole="header" style={styles.sectionTitle}>More pickup spots</Text>
                ) : null}
                {others.map((spot) => (
                  <TouchableOpacity
                    key={spot.id}
                    accessibilityLabel={`${spot.label}, ${itemsLabel(spot.listings.length)}`}
                    accessibilityRole="button"
                    onPress={() => focusSpot(spot.id)}
                    style={styles.row}
                  >
                    <Ionicons color={colors.success} name="location-outline" size={24} />
                    <View style={styles.flex}>
                      <Text style={styles.rowName}>{spot.label}</Text>
                      <Text numberOfLines={1} style={styles.caption}>
                        {itemsLabel(spot.listings.length)} · {spot.address}
                      </Text>
                    </View>
                    <Ionicons color={colors.textMuted} name="chevron-forward" size={18} />
                  </TouchableOpacity>
                ))}
              </>
            )}
          </ScrollView>
          ) : null}
        </View>
      </View>
      <KeyboardDoneBar nativeID="map-keyboard" />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  mapArea: { flex: 1, backgroundColor: colors.mapBackground },
  topOverlay: { position: "absolute", top: 12, left: 12, right: 12, gap: 8 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  floatingButton: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -2 },
    elevation: 8,
  },
  sheetToggle: { minHeight: 44, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  handle: { alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 8 },
  sheetToggleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  toggleText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  sheetContent: { paddingHorizontal: 20, paddingBottom: 16, gap: 10 },
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8, gap: 12 },
  caption: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 12,
    paddingLeft: 12,
    backgroundColor: colors.background,
  },
  input: { flex: 1, minHeight: 44, color: colors.text, fontSize: 15 },
  clear: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  mapControls: { flexDirection: "row", gap: 8 },
  control: {
    backgroundColor: colors.overlay,
    borderRadius: 12,
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  controlText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  textButton: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  cardContent: { gap: 6 },
  badge: { color: colors.success, fontSize: fontSize.footnote, fontWeight: "700" },
  spotName: { fontSize: 18, fontWeight: "600", color: colors.text },
  body: { fontSize: 14, lineHeight: 20, color: colors.textBody, fontStyle: "italic" },
  directions: { marginTop: 6 },
  items: { borderTopWidth: 1, borderTopColor: colors.border, marginHorizontal: -20 },
  itemRow: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  thumb: { width: 48, height: 48, borderRadius: 8, backgroundColor: colors.surfaceStrong },
  thumbEmpty: { alignItems: "center", justifyContent: "center", backgroundColor: colors.placeholder },
  itemName: { fontSize: 15, fontWeight: "600", color: colors.text },
  itemMeta: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  itemPrice: { fontSize: 14, color: colors.textBody },
  sectionTitle: { color: colors.text, fontSize: fontSize.title, fontWeight: "600" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    minHeight: 72,
  },
  rowName: { fontSize: 15, fontWeight: "600", color: colors.text },
  empty: { alignItems: "center", padding: 20, gap: 8, backgroundColor: colors.surfaceMuted, borderRadius: 12 },
  emptyText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: "center" },
});
