import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import SelliHeader from "../../components/SelliHeader";
import GuestPreviewBanner from "../../components/GuestPreviewBanner";
import StatusPill from "../../components/StatusPill";
import { ErrorMessage } from "../../components/ui";
import type { Shop } from "../../lib/database.types";
import { supabase } from "../../lib/supabase";
import { BOOKMARKED_ITEM_IDS, CART_ITEM_IDS, ITEMS } from "../../mock-data";
import { useAuth } from "../../providers/AuthProvider";

export default function MeScreen() {
  const { exitGuest, isGuest, user } = useAuth();
  const [shops, setShops] = useState<Shop[]>([]);
  const [isLoadingShops, setIsLoadingShops] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generalListings = ITEMS.filter((item) => !item.shopId);
  const displayName = user?.email?.split("@")[0] ?? "Selli seller";

  const loadShops = useCallback(async (refresh = false) => {
    if (isGuest || !user) {
      setShops([]);
      setIsLoadingShops(false);
      setIsRefreshing(false);
      return;
    }

    refresh ? setIsRefreshing(true) : setIsLoadingShops(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from("shops")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (queryError) {
      setError(queryError.message);
    } else {
      setShops(data);
    }
    setIsLoadingShops(false);
    setIsRefreshing(false);
  }, [isGuest, user]);

  useFocusEffect(
    useCallback(() => {
      void loadShops();
    }, [loadShops]),
  );

  async function signOut() {
    setIsSigningOut(true);
    setError(null);
    if (isGuest) {
      await exitGuest();
      setIsSigningOut(false);
      router.replace("/sign-in");
      return;
    }

    const { error: signOutError } = await supabase.auth.signOut();
    setIsSigningOut(false);

    if (signOutError) {
      setError(signOutError.message);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            onRefresh={() => void loadShops(true)}
            refreshing={isRefreshing}
            tintColor="#111111"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <SelliHeader />
        <GuestPreviewBanner />

        <View style={styles.identitySection}>
          <View style={styles.avatar} />
          {isGuest ? (
            <>
              <Text style={styles.guestName}>Guest</Text>
              <Text style={styles.guestDescription}>Preview mode</Text>
            </>
          ) : (
            <>
              <TouchableOpacity accessibilityRole="button">
                <Text style={styles.changePhoto}>Change photo</Text>
              </TouchableOpacity>
              <View style={styles.nameField}>
                <Text style={styles.fieldLabel}>Display name</Text>
                <TextInput
                  accessibilityLabel="Display name"
                  defaultValue={displayName}
                  style={styles.nameInput}
                />
              </View>
              <Text style={styles.email}>{user?.email}</Text>
            </>
          )}
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          style={styles.listItemBtn}
          onPress={() => router.push("/add-listing")}
        >
          <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
          <Text style={styles.listItemBtnText}>List an item</Text>
        </TouchableOpacity>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>General listings ({generalListings.length})</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => router.push("/add-listing")}>
            <Text style={styles.sectionAction}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {generalListings.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              No standalone listings yet. Tap “List an item” to post something without a shop.
            </Text>
          </View>
        ) : (
          <View>
            {generalListings.map((item) => (
              <View key={item.id} style={styles.listingRow}>
                <View style={styles.listingThumb} />
                <View style={styles.listingInfo}>
                  <Text style={styles.listingName}>{item.name}</Text>
                  <Text style={styles.listingPrice}>${item.price}</Text>
                  <View style={styles.tagsRow}>
                    {item.tags.map((tag) => (
                      <View key={tag} style={styles.tagChip}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
                <StatusPill status={item.status} />
              </View>
            ))}
          </View>
        )}

        <View style={styles.sectionRow}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>My shops ({shops.length})</Text>
            {!isGuest && !isLoadingShops && !error ? (
              <View accessibilityLabel="Live Supabase data" style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveBadgeText}>Supabase live</Text>
              </View>
            ) : null}
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.newShopBtn}
            onPress={() =>
              isGuest ? void signOut() : router.push("/create-shop")
            }
          >
            <Text style={styles.newShopText}>{isGuest ? "Sign in" : "+ New shop"}</Text>
          </TouchableOpacity>
        </View>

        {error ? <ErrorMessage message={error} /> : null}

        {isLoadingShops ? (
          <View style={styles.shopLoadingState}>
            <ActivityIndicator color="#111111" />
            <Text style={styles.emptyText}>Loading your shops…</Text>
          </View>
        ) : shops.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {isGuest
                ? "Sign in to create a shop and save it with Supabase."
                : "No shops yet. Create one to start selling."}
            </Text>
          </View>
        ) : (
          shops.map((shop) => (
            <View key={shop.id} style={styles.shopCard}>
              <View style={styles.shopCover} />
              <View style={styles.shopCardBody}>
                <View style={styles.shopCardRow}>
                  <View style={styles.shopCardInfo}>
                    <Text style={styles.shopName}>{shop.name}</Text>
                    <Text numberOfLines={2} style={styles.shopStats}>
                      {shop.description || "No description provided"}
                    </Text>
                  </View>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({ pathname: "/shops/[id]", params: { id: shop.id } })
                    }
                  >
                    <Text style={styles.viewLink}>View</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.shopActionsRow}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.shopActionPrimary}
                    onPress={() => router.push("/add-listing")}
                  >
                    <Text style={styles.shopActionPrimaryText}>Add listing</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.shopActionSecondary}
                    onPress={() =>
                      router.push({ pathname: "/shops/[id]", params: { id: shop.id } })
                    }
                  >
                    <Text style={styles.shopActionSecondaryText}>Shop details</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}

        <View style={styles.settingsList}>
          <View style={styles.settingsDivider} />
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.settingsRow}
            onPress={() => router.push("/(tabs)/my-items")}
          >
            <Text style={styles.settingsLabel}>My Items</Text>
            <Text style={styles.settingsValue}>
              {CART_ITEM_IDS.length + BOOKMARKED_ITEM_IDS.length}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={isSigningOut}
            style={styles.settingsRow}
            onPress={() => void signOut()}
          >
            <Text style={styles.settingsLabel}>{isGuest ? "Exit guest preview" : "Sign out"}</Text>
            {isSigningOut ? <ActivityIndicator color="#111111" size="small" /> : null}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 16 },
  identitySection: { alignItems: "center", gap: 8, paddingVertical: 4 },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: "#EDEDED" },
  guestName: { color: "#111111", fontSize: 20, fontWeight: "600" },
  guestDescription: { color: "#5C5C5C", fontSize: 13 },
  changePhoto: { fontSize: 13, color: "#111111", textDecorationLine: "underline" },
  nameField: { gap: 6, width: "100%" },
  fieldLabel: { fontSize: 13, fontWeight: "500", color: "#111111" },
  nameInput: {
    borderColor: "#CFCFCF",
    borderRadius: 10,
    borderWidth: 1,
    color: "#111111",
    fontSize: 15,
    height: 44,
    paddingHorizontal: 12,
  },
  email: { fontSize: 13, color: "#5C5C5C", alignSelf: "flex-start" },
  listItemBtn: {
    alignItems: "center",
    backgroundColor: "#111111",
    borderRadius: 12,
    flexDirection: "row",
    gap: 8,
    height: 50,
    justifyContent: "center",
  },
  listItemBtnText: { fontSize: 16, fontWeight: "600", color: "#FFFFFF" },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitleRow: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: 8 },
  sectionTitle: { fontSize: 17, fontWeight: "600", color: "#111111" },
  liveBadge: {
    alignItems: "center",
    backgroundColor: "#ECFDF3",
    borderRadius: 10,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  liveDot: { backgroundColor: "#17B26A", borderRadius: 3, height: 6, width: 6 },
  liveBadgeText: { color: "#067647", fontSize: 10, fontWeight: "600" },
  sectionAction: { fontSize: 13, color: "#111111" },
  newShopBtn: {
    alignItems: "center",
    borderColor: "#111111",
    borderRadius: 16,
    borderWidth: 1,
    height: 32,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  newShopText: { fontSize: 13, fontWeight: "600", color: "#111111" },
  emptyState: { backgroundColor: "#F7F7F7", borderRadius: 10, padding: 14 },
  emptyText: { fontSize: 13, color: "#5C5C5C", lineHeight: 20 },
  listingRow: {
    alignItems: "center",
    borderBottomColor: "#E0E0E0",
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 12,
    paddingVertical: 10,
  },
  listingThumb: { width: 56, height: 56, borderRadius: 8, backgroundColor: "#EDEDED" },
  listingInfo: { flex: 1, gap: 2 },
  listingName: { fontSize: 14, fontWeight: "600", color: "#111111" },
  listingPrice: { fontSize: 13, color: "#5C5C5C" },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 2 },
  tagChip: {
    borderColor: "#E0E0E0",
    borderRadius: 4,
    borderWidth: 1,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  tagText: { fontSize: 10, color: "#5C5C5C" },
  shopLoadingState: { alignItems: "center", flexDirection: "row", gap: 8, paddingVertical: 12 },
  shopCard: { borderWidth: 1, borderColor: "#E0E0E0", borderRadius: 14, overflow: "hidden" },
  shopCover: { height: 72, backgroundColor: "#E6DCCB" },
  shopCardBody: { padding: 12, gap: 10 },
  shopCardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  shopCardInfo: { flex: 1, paddingRight: 12 },
  shopName: { fontSize: 15, fontWeight: "600", color: "#111111" },
  shopStats: { fontSize: 12, color: "#5C5C5C", lineHeight: 17, marginTop: 2 },
  viewLink: { fontSize: 13, color: "#111111", textDecorationLine: "underline" },
  shopActionsRow: { flexDirection: "row", gap: 8 },
  shopActionPrimary: {
    alignItems: "center",
    backgroundColor: "#111111",
    borderRadius: 10,
    flex: 1,
    height: 38,
    justifyContent: "center",
  },
  shopActionPrimaryText: { fontSize: 13, fontWeight: "600", color: "#FFFFFF" },
  shopActionSecondary: {
    alignItems: "center",
    borderColor: "#CFCFCF",
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    height: 38,
    justifyContent: "center",
  },
  shopActionSecondaryText: { fontSize: 13, color: "#111111" },
  settingsList: { marginTop: 4 },
  settingsDivider: { height: 1, backgroundColor: "#E0E0E0" },
  settingsRow: {
    alignItems: "center",
    borderBottomColor: "#E0E0E0",
    borderBottomWidth: 1,
    flexDirection: "row",
    height: 52,
    justifyContent: "space-between",
  },
  settingsLabel: { fontSize: 15, color: "#111111" },
  settingsValue: { fontSize: 13, color: "#5C5C5C" },
});
