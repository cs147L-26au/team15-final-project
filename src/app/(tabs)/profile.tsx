import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Avatar from "../../components/Avatar";
import CollectionsStrip from "../../components/CollectionsStrip";
import GuestPreviewBanner from "../../components/GuestPreviewBanner";
import SelliHeader from "../../components/SelliHeader";
import StatusPill from "../../components/StatusPill";
import { ErrorMessage } from "../../components/ui";
import { formatPaymentSummary } from "../../lib/payment-methods";
import { supabase } from "../../lib/supabase";
import { ITEMS } from "../../mock-data";
import { useAuth } from "../../providers/AuthProvider";
import { useProfile } from "../../providers/ProfileProvider";

type Counts = { listings: number; collections: number; saved: number };
const EMPTY_COUNTS: Counts = { listings: 0, collections: 0, saved: 0 };

function memberSince(createdAt?: string) {
  if (!createdAt) return null;
  return new Date(createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export default function MeScreen() {
  const { isGuest } = useAuth();
  return isGuest ? <GuestMeScreen /> : <AccountMeScreen />;
}

function AccountMeScreen() {
  const { user } = useAuth();
  const { avatarUrl, error: profileError, profile, refreshProfile } = useProfile();
  const [refreshKey, setRefreshKey] = useState(0);
  const [counts, setCounts] = useState<Counts>(EMPTY_COUNTS);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAccountData = useCallback(
    async (refresh = false) => {
      if (!user) return;
      refresh ? setIsRefreshing(true) : setIsLoading(true);
      setError(null);

      if (refresh) setRefreshKey((key) => key + 1);

      // Collections and saved counts come from the collections strip, which loads them anyway.
      const [listingsResult] = await Promise.all([
        supabase.from("listings").select("*", { count: "exact", head: true }).eq("user_id", user.id),
        refresh ? refreshProfile() : Promise.resolve(),
      ]);

      if (listingsResult.error) {
        setError(listingsResult.error.message);
      } else {
        setCounts((current) => ({ ...current, listings: listingsResult.count ?? 0 }));
      }
      setIsLoading(false);
      setIsRefreshing(false);
    },
    [user, refreshProfile],
  );

  useFocusEffect(
    useCallback(() => {
      void loadAccountData();
    }, [loadAccountData]),
  );

  const displayName = profile?.display_name ?? user?.email?.split("@")[0] ?? "";
  const since = memberSince(profile?.created_at ?? user?.created_at);
  const paymentSummary = formatPaymentSummary(profile?.payment_methods, profile?.venmo_username);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            onRefresh={() => void loadAccountData(true)}
            refreshing={isRefreshing}
            tintColor="#111111"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <SelliHeader />

        <View style={styles.identitySection}>
          <Avatar name={displayName} size={96} uri={avatarUrl} />
          <Text style={styles.displayName}>{displayName}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          {since ? <Text style={styles.memberSince}>Member since {since}</Text> : null}
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.push("/edit-profile")}
            style={styles.editProfileBtn}
          >
            <Text style={styles.editProfileText}>Edit profile</Text>
          </TouchableOpacity>
        </View>

        {profile ? (
          paymentSummary ? (
            <View style={styles.paymentRow}>
              <Ionicons name="wallet-outline" size={18} color="#3D3D3D" />
              <Text style={styles.paymentText}>Accepts {paymentSummary}</Text>
            </View>
          ) : (
            // Optional, but nudge sellers to share it so buyers come ready.
            <TouchableOpacity
              accessibilityHint="Opens Edit profile"
              accessibilityRole="button"
              onPress={() => router.push("/edit-profile")}
              style={styles.paymentPrompt}
            >
              <View style={styles.paymentPromptIcon}>
                <Ionicons name="wallet-outline" size={20} color="#3B4E8A" />
              </View>
              <View style={styles.paymentPromptCopy}>
                <Text style={styles.paymentPromptTitle}>Let buyers know how to pay</Text>
                <Text style={styles.paymentPromptText}>
                  Add Cash, Venmo, or Zelle so buyers come ready at pickup.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#767676" />
            </TouchableOpacity>
          )
        ) : null}

        {profileError ? <ErrorMessage message={profileError} /> : null}
        {error ? <ErrorMessage message={error} /> : null}

        <View accessibilityRole="summary" style={styles.statsRow}>
          <Stat label="Listings" loading={isLoading} onPress={() => router.navigate("/(tabs)/my-items")} value={counts.listings} />
          <View style={styles.statDivider} />
          <Stat label="Collections" loading={isLoading} onPress={() => router.push("/saved-items")} value={counts.collections} />
          <View style={styles.statDivider} />
          <Stat label="Saved" loading={isLoading} onPress={() => router.push("/saved-items")} value={counts.saved} />
        </View>

        <CollectionsStrip
          onCounts={({ collections, saved }) => setCounts((current) => ({ ...current, collections, saved }))}
          refreshKey={refreshKey}
          showCount
          title="My collections"
        />

        <View style={styles.settingsList}>
          <View style={styles.settingsDivider} />
          <SettingsRow
            icon="heart-outline"
            label="Welcome tour & community norms"
            onPress={() => router.push({ pathname: "/onboarding", params: { review: "1" } })}
          />
          <SettingsRow
            icon="settings-outline"
            label="Settings"
            onPress={() => router.push("/settings")}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({
  label,
  loading,
  value,
  onPress,
}: {
  label: string;
  loading: boolean;
  value: number;
  onPress?: () => void;
}) {
  const content = (
    <>
      <Text style={styles.statValue}>{loading ? "–" : value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </>
  );
  if (!onPress) {
    return (
      <View accessibilityLabel={`${value} ${label}`} style={styles.stat}>
        {content}
      </View>
    );
  }
  return (
    <TouchableOpacity
      accessibilityHint={`Opens your ${label.toLowerCase()}`}
      accessibilityLabel={`${value} ${label}`}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.stat}
    >
      {content}
    </TouchableOpacity>
  );
}

function SettingsRow({
  icon,
  label,
  onPress,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  value?: string;
}) {
  return (
    <TouchableOpacity accessibilityRole="button" onPress={onPress} style={styles.settingsRow}>
      <View style={styles.settingsRowLeft}>
        <Ionicons name={icon} size={20} color="#3D3D3D" />
        <Text style={styles.settingsLabel}>{label}</Text>
      </View>
      <View style={styles.settingsRowLeft}>
        {value ? <Text style={styles.settingsValue}>{value}</Text> : null}
        <Ionicons name="chevron-forward" size={16} color="#767676" />
      </View>
    </TouchableOpacity>
  );
}

function GuestMeScreen() {
  const { exitGuest } = useAuth();
  const [isLeaving, setIsLeaving] = useState(false);
  const generalListings = ITEMS.filter((item) => item.status !== "Sold").slice(0, 4);

  async function leaveGuestMode() {
    setIsLeaving(true);
    await exitGuest();
    setIsLeaving(false);
    router.replace("/sign-in");
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <SelliHeader />
        <GuestPreviewBanner />

        <View style={styles.identitySection}>
          <Avatar name="Guest" size={96} />
          <Text style={styles.displayName}>Guest</Text>
          <Text style={styles.email}>Preview mode</Text>
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          style={styles.listItemBtn}
          onPress={() => router.push("/add-listing")}
        >
          <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
          <Text style={styles.listItemBtnText}>Preview listing form</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Sample listings ({generalListings.length})</Text>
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

        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Sign in to set up your profile and start selling.</Text>
        </View>

        <View style={styles.settingsList}>
          <View style={styles.settingsDivider} />
          <TouchableOpacity
            accessibilityRole="button"
            disabled={isLeaving}
            onPress={() => void leaveGuestMode()}
            style={styles.settingsRow}
          >
            <View style={styles.settingsRowLeft}>
              <Ionicons name="log-in-outline" size={20} color="#3D3D3D" />
              <Text style={styles.settingsLabel}>Exit guest preview</Text>
            </View>
            {isLeaving ? <ActivityIndicator color="#111111" size="small" /> : null}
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
  identitySection: { alignItems: "center", gap: 4, paddingVertical: 4 },
  displayName: { color: "#111111", fontSize: 22, fontWeight: "700", marginTop: 8 },
  email: { color: "#5C5C5C", fontSize: 13 },
  memberSince: { color: "#767676", fontSize: 12 },
  editProfileBtn: {
    alignItems: "center",
    borderColor: "#111111",
    borderRadius: 18,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    marginTop: 10,
    paddingHorizontal: 18,
  },
  editProfileText: { color: "#111111", fontSize: 14, fontWeight: "600" },
  paymentRow: {
    alignItems: "center",
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
  },
  paymentText: { color: "#3D3D3D", flexShrink: 1, fontSize: 13 },
  paymentPrompt: {
    alignItems: "center",
    backgroundColor: "#F3F5FB",
    borderColor: "#DCE1F0",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 14,
  },
  paymentPromptIcon: {
    alignItems: "center",
    backgroundColor: "#E6E9F4",
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  paymentPromptCopy: { flex: 1, gap: 2 },
  paymentPromptTitle: { color: "#111111", fontSize: 14, fontWeight: "600" },
  paymentPromptText: { color: "#5C5C5C", fontSize: 12, lineHeight: 17 },
  statsRow: {
    alignItems: "center",
    backgroundColor: "#F7F7F7",
    borderRadius: 12,
    flexDirection: "row",
    paddingVertical: 14,
  },
  stat: { alignItems: "center", flex: 1, gap: 2 },
  statValue: { color: "#111111", fontSize: 20, fontWeight: "700" },
  statLabel: { color: "#5C5C5C", fontSize: 12 },
  statDivider: { backgroundColor: "#E0E0E0", height: 28, width: 1 },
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
  sectionTitle: { fontSize: 17, fontWeight: "600", color: "#111111" },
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
  settingsRowLeft: { alignItems: "center", flexDirection: "row", gap: 10 },
  settingsLabel: { fontSize: 15, color: "#111111" },
  settingsValue: { fontSize: 13, color: "#5C5C5C" },
});
