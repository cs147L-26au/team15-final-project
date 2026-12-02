import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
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
import { filterSpots, groupSpotPins, spotsForPin, type PickupSpot, walkingDirectionsUrl } from "../lib/pickup-spots";
import { supabase } from "../lib/supabase";
import { useAccessibility } from "../providers/AccessibilityProvider";
import { useAuth } from "../providers/AuthProvider";
import { type Colors, radius, typography } from "../theme";
import CampusMap from "./CampusMap";
import EmptyState from "./EmptyState";
import { PickupArt } from "./illustrations/EmptyArt";
import ListingThumb from "./ListingThumb";
import GuestPreviewBanner from "./GuestPreviewBanner";
import StatusPill from "./StatusPill";
import { Button, ErrorMessage } from "./ui";
import { KeyboardDoneBar } from "./KeyboardDoneBar";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

const PREVIEW_SPOTS = previewPickupSpots();

const ITEM_CARD = 112;
const FLOAT = {
  shadowColor: "#000000",
  shadowOffset: { height: 2, width: 0 },
  shadowOpacity: 0.14,
  shadowRadius: 6,
  elevation: 3,
} as const;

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
  const pinSpots = useMemo(() => spotsForPin(filtered, selected?.id ?? null), [filtered, selected?.id]);
  const pinListings = pinSpots.flatMap((spot) => spot.listings);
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
  // Every item at the selected spot, and the first few at each other spot for its row.
  const photoPaths = filtered.flatMap((spot) =>
    (pinSpots.some((selectedSpot) => selectedSpot.id === spot.id) ? spot.listings : spot.listings.slice(0, 3)).map((l) => l.imagePath),
  );
  const selectedPaths = photoPaths.join("|");
  useEffect(() => {
    if (isPreview || photoPaths.every((p) => !p)) return;
    let cancelled = false;
    void signImagePaths(supabase, photoPaths).then((urls) => {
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

  const others = filtered.filter((spot) => !pinSpots.some((selectedSpot) => selectedSpot.id === spot.id));
  const summary = `${filtered.length} ${filtered.length === 1 ? "spot" : "spots"} · ${itemsLabel(totalItems)} for sale`;

  const photoOf = (listing: PickupSpot["listings"][number]) =>
    listing.imageUrl ?? (listing.imagePath ? thumbs.get(listing.imagePath) : undefined) ?? null;

  const itemRows = selected
    ? pinListings.map((listing) => {
        const thumb = photoOf(listing);
        return (
          <TouchableOpacity
            key={listing.id}
            accessibilityLabel={`${listing.name}, ${formatListingPrice(listing.priceCents)}${listing.status === "reserved" ? ", reserved" : ""}${listing.sellerId === user?.id ? ", your listing" : ""}`}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/item-detail", params: { id: listing.id } })}
            style={styles.itemCard}
          >
            <ListingThumb size={ITEM_CARD} uri={thumb} />
            {listing.status === "reserved" ? (
              <View style={styles.itemPill}>
                <StatusPill status="Reserved" />
              </View>
            ) : null}
            <Text style={styles.itemPrice}>{formatListingPrice(listing.priceCents)}</Text>
            <Text numberOfLines={1} style={styles.itemName}>{listing.name}</Text>
            {listing.sellerId === user?.id ? <Text style={styles.caption}>Yours</Text> : null}
          </TouchableOpacity>
        );
      })
    : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      {isPreview ? <View style={styles.header}>
        <GuestPreviewBanner />
      </View> : null}

      {/* The map fills everything below the safe area; search, controls and spot details float on it. */}
      <View style={styles.mapArea}>
        <CampusMap command={command} onSelect={(id) => { focusSpot(id); setSheetOpen(true); }} pins={pins} selectedId={isSheetOpen ? selected?.id ?? null : null} />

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
                <Text style={styles.badge}>{itemsLabel(pinListings.length)} here</Text>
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
              <EmptyState
                art={<PickupArt width={140} />}
                body={query ? "Try another item or place name." : "When sellers add a pickup spot to a listing, it shows up here."}
                title={query ? "No matching spots" : "No pickup spots yet"}
              />
            ) : null}

            {(
              <>
                {itemRows && itemRows.length > 0 ? (
                  <ScrollView contentContainerStyle={styles.items} horizontal showsHorizontalScrollIndicator={false} style={styles.itemsScroll}>
                    {itemRows}
                  </ScrollView>
                ) : null}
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
                    <View style={styles.pinIcon}>
                      <Ionicons color={colors.success} name="location" size={18} />
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.rowName}>{spot.label}</Text>
                      <Text numberOfLines={1} style={styles.caption}>{itemsLabel(spot.listings.length)}</Text>
                    </View>
                    <View style={styles.stack}>
                      {spot.listings.slice(0, 3).map((l, i) => (
                        <View key={l.id} style={[styles.stackThumb, i > 0 && styles.stackOverlap]}>
                          <ListingThumb size={36} uri={photoOf(l)} />
                        </View>
                      ))}
                    </View>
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
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
    ...FLOAT,
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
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
  // Controls that float on the map are white with a soft shadow, like those on photos.
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 23,
    minHeight: 46,
    paddingLeft: 14,
    backgroundColor: colors.background,
    ...FLOAT,
  },
  input: { flex: 1, minHeight: 44, color: colors.text, fontSize: 15 },
  clear: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  mapControls: { flexDirection: "row", gap: 8 },
  control: {
    backgroundColor: colors.overlay,
    borderRadius: radius.pill,
    minHeight: 36,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    ...FLOAT,
  },
  controlText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  textButton: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  cardContent: { gap: 6 },
  badge: { ...typography.eyebrow, color: colors.success },
  spotName: { ...typography.heading, color: colors.text },
  body: { fontSize: 14, lineHeight: 20, color: colors.textBody, fontStyle: "italic" },
  directions: { marginTop: 6 },
  itemsScroll: { marginHorizontal: -20 },
  items: { gap: 12, paddingHorizontal: 20, paddingVertical: 4 },
  itemCard: { width: ITEM_CARD },
  itemPill: { left: 6, position: "absolute", top: 6 },
  itemName: { ...typography.listingTitle, color: colors.text },
  itemPrice: { ...typography.price, color: colors.text, marginTop: 6 },
  sectionTitle: { ...typography.eyebrow, color: colors.textSecondary, marginTop: 12 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 64,
    paddingVertical: 8,
  },
  pinIcon: {
    alignItems: "center",
    backgroundColor: colors.successSurface,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  stack: { flexDirection: "row" },
  stackThumb: { borderColor: colors.background, borderRadius: 10, borderWidth: 2 },
  stackOverlap: { marginLeft: -14 },
  rowName: { ...typography.bodyStrong, color: colors.text },
});
