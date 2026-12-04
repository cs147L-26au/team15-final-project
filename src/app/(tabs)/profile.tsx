import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { type ComponentRef, useCallback, useRef, useState } from "react";
import {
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
import GuestPreviewBanner, { useGuestSignIn } from "../../components/GuestPreviewBanner";
import MyListingsSection from "../../components/MyListingsSection";
import PurchasesSection from "../../components/PurchasesSection";
import SelliHeader from "../../components/SelliHeader";
import { ErrorMessage } from "../../components/ui";
import { formatPaymentSummary } from "../../lib/payment-methods";
import { PREVIEW_COLLECTIONS, PREVIEW_SAVED_IDS, previewMyListings } from "../../lib/preview-data";
import { useAccessibility } from "../../providers/AccessibilityProvider";
import { useAuth } from "../../providers/AuthProvider";
import { useProfile } from "../../providers/ProfileProvider";
import { type Colors } from "../../theme";
import { useTheme, useThemedStyles } from "../../providers/ThemeProvider";

type Counts = { listings: number; collections: number; saved: number };
const EMPTY_COUNTS: Counts = { listings: 0, collections: 0, saved: 0 };

function memberSince(createdAt?: string) {
  if (!createdAt) return null;
  return new Date(createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

// Guests see this same screen with sample data, so the preview matches the real app.
const PREVIEW_COUNTS: Counts = {
  listings: previewMyListings().length,
  collections: PREVIEW_COLLECTIONS.length,
  saved: PREVIEW_SAVED_IDS.length,
};

type MeTab = "listings" | "collections" | "purchases";
const ME_TABS: { key: MeTab; label: string }[] = [
  { key: "listings", label: "Listings" },
  { key: "collections", label: "Collections" },
  { key: "purchases", label: "Purchases" },
];

export default function MeScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { isGuest, user } = useAuth();
  const isPreview = !user && isGuest;
  const { promptSignIn } = useGuestSignIn();
  const { avatarUrl, error: profileError, profile, refreshProfile } = useProfile();
  const [refreshKey, setRefreshKey] = useState(0);
  const [counts, setCounts] = useState<Counts>(isPreview ? PREVIEW_COUNTS : EMPTY_COUNTS);
  const [isLoading, setIsLoading] = useState(!isPreview);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { reduceMotion } = useAccessibility();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const listingsY = useRef(0);
  const [tab, setTab] = useState<MeTab>("listings");
  const setListingCount = useCallback(
    (listings: number) => setCounts((current) => ({ ...current, listings })),
    [],
  );

  const loadAccountData = useCallback(
    async (refresh = false) => {
      if (!user) return;
      refresh ? setIsRefreshing(true) : setIsLoading(true);
      setError(null);

      if (refresh) setRefreshKey((key) => key + 1);

      // Listing, collection and saved counts come from the sections below, which load them anyway.
      try {
        if (refresh) await refreshProfile();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not refresh your profile.");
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

  const displayName = isPreview ? "Guest" : profile?.display_name ?? user?.email?.split("@")[0] ?? "";
  const openSaved = () => (isPreview ? promptSignIn("see your saved items") : router.push("/saved-items"));
  const editProfile = () => (isPreview ? promptSignIn("set up your profile") : router.push("/edit-profile"));
  const since = memberSince(profile?.created_at ?? user?.created_at);
  const paymentSummary = formatPaymentSummary(profile?.payment_methods, profile?.venmo_username, profile?.preferred_payment);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          isPreview ? undefined : (
            <RefreshControl
              onRefresh={() => void loadAccountData(true)}
              refreshing={isRefreshing}
              tintColor={colors.text}
            />
          )
        }
        showsVerticalScrollIndicator={false}
      >
        <SelliHeader />
        <GuestPreviewBanner />

        <View style={styles.identitySection}>
          <Avatar name={displayName} size={96} uri={avatarUrl} />
          <Text style={styles.displayName}>{displayName}</Text>
          <Text style={styles.email}>{isPreview ? "Sample profile" : user?.email}</Text>
          {since ? <Text style={styles.memberSince}>Member since {since}</Text> : null}
          <TouchableOpacity accessibilityRole="button" onPress={editProfile} style={styles.editProfileBtn}>
            <Text style={styles.editProfileText}>Edit profile</Text>
          </TouchableOpacity>
        </View>

        {profile || isPreview ? (
          paymentSummary ? (
            <View style={styles.paymentRow}>
              <Ionicons name="wallet-outline" size={18} color={colors.textBody} />
              <Text style={styles.paymentText}>Accepts {paymentSummary}</Text>
            </View>
          ) : (
            // Optional, but nudge sellers to share it so buyers come ready.
            <TouchableOpacity
              accessibilityHint="Opens Edit profile"
              accessibilityRole="button"
              onPress={editProfile}
              style={styles.paymentPrompt}
            >
              <View style={styles.paymentPromptIcon}>
                <Ionicons name="wallet-outline" size={20} color={colors.link} />
              </View>
              <View style={styles.paymentPromptCopy}>
                <Text style={styles.paymentPromptTitle}>Let buyers know how to pay</Text>
                <Text style={styles.paymentPromptText}>
                  Add Cash, Venmo, or Zelle so buyers come ready at pickup.
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )
        ) : null}

        {profileError ? <ErrorMessage message={profileError} /> : null}
        {error ? <ErrorMessage message={error} /> : null}

        <View accessibilityRole="summary" style={styles.statsRow}>
          <Stat
            label={["Listing", "Listings"]}
            loading={isLoading}
            onPress={() => {
              setTab("listings");
              scrollRef.current?.scrollTo({ y: listingsY.current, animated: !reduceMotion });
            }}
            value={counts.listings}
          />
          {/* Collections have their own tab below, so they don't need a stat too. */}
          <View style={styles.statDivider} />
          <Stat label={["Saved", "Saved"]} loading={isLoading} onPress={openSaved} value={counts.saved} />
        </View>

        {/* Listings, collections and purchases side by side, so none is buried below the others. */}
        <View onLayout={(e) => (listingsY.current = e.nativeEvent.layout.y)} style={styles.tabsBlock}>
          <View accessibilityRole="tablist" style={styles.segment}>
            {ME_TABS.map(({ key, label }) => {
              const selected = tab === key;
              return (
                <TouchableOpacity
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  key={key}
                  onPress={() => setTab(key)}
                  style={[styles.segmentOption, selected && styles.segmentSelected]}
                >
                  <Text numberOfLines={1} style={[styles.segmentText, selected && styles.segmentTextSelected]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* All three stay mounted (hidden when not chosen) so their counts stay current. */}
          <View style={tab === "listings" ? null : styles.hidden}>
            <MyListingsSection hideTitle onCount={setListingCount} refreshKey={refreshKey} />
          </View>
          <View style={tab === "collections" ? null : styles.hidden}>
            <CollectionsStrip
              onCounts={({ collections, saved }) => setCounts((current) => ({ ...current, collections, saved }))}
              refreshKey={refreshKey}
              showCount
              title="Your collections"
            />
          </View>
          <View style={tab === "purchases" ? null : styles.hidden}>
            {isPreview ? (
              <Text style={styles.email}>Sign in to see things you've bought.</Text>
            ) : (
              <PurchasesSection />
            )}
          </View>
        </View>

        <View style={styles.settingsList}>
          <View style={styles.settingsDivider} />
          <SettingsRow
            icon="notifications-outline"
            label="Item alerts"
            onPress={() => router.push("/alerts")}
          />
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
  label: [singular, plural],
  loading,
  value,
  onPress,
}: {
  /** Singular and plural, so it reads "1 Collection" and "2 Collections". */
  label: [string, string];
  loading: boolean;
  value: number;
  onPress?: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const label = value === 1 ? singular : plural;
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
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <TouchableOpacity accessibilityRole="button" onPress={onPress} style={styles.settingsRow}>
      <View style={styles.settingsRowLeft}>
        <Ionicons name={icon} size={20} color={colors.textBody} />
        <Text style={styles.settingsLabel}>{label}</Text>
      </View>
      <View style={styles.settingsRowLeft}>
        {value ? <Text style={styles.settingsValue}>{value}</Text> : null}
        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 16 },
  identitySection: { alignItems: "center", gap: 4, paddingVertical: 4 },
  displayName: { color: colors.text, fontSize: 22, fontWeight: "700", marginTop: 8 },
  email: { color: colors.textSecondary, fontSize: 13 },
  memberSince: { color: colors.textMuted, fontSize: 12 },
  editProfileBtn: {
    alignItems: "center",
    borderColor: colors.ink,
    borderRadius: 18,
    borderWidth: 1,
    minHeight: 36,
    paddingVertical: 6,
    justifyContent: "center",
    marginTop: 10,
    paddingHorizontal: 18,
  },
  editProfileText: { color: colors.text, fontSize: 14, fontWeight: "600" },
  paymentRow: {
    alignItems: "center",
    alignSelf: "center",
    flexDirection: "row",
    gap: 6,
  },
  paymentText: { color: colors.textBody, flexShrink: 1, fontSize: 13 },
  paymentPrompt: {
    alignItems: "center",
    backgroundColor: colors.accentSurface,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    padding: 14,
  },
  paymentPromptIcon: {
    alignItems: "center",
    backgroundColor: colors.accentSurface,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  paymentPromptCopy: { flex: 1, gap: 2 },
  paymentPromptTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
  paymentPromptText: { color: colors.textSecondary, fontSize: 12, lineHeight: 17 },
  tabsBlock: { gap: 14 },
  segment: { backgroundColor: colors.surfaceMuted, borderRadius: 12, flexDirection: "row", padding: 4 },
  segmentOption: { alignItems: "center", borderRadius: 10, flex: 1, justifyContent: "center", minHeight: 40, paddingHorizontal: 4 },
  // A step darker than the bar's gray, so the chosen tab reads without the accent color.
  segmentSelected: { backgroundColor: colors.selectedFill },
  segmentText: { color: colors.textSecondary, fontSize: 14, fontWeight: "600" },
  segmentTextSelected: { color: colors.text },
  hidden: { display: "none" },
  statsRow: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    flexDirection: "row",
    paddingVertical: 14,
  },
  stat: { alignItems: "center", flex: 1, gap: 2 },
  statValue: { color: colors.text, fontSize: 20, fontWeight: "700" },
  statLabel: { color: colors.textSecondary, fontSize: 12 },
  statDivider: { backgroundColor: colors.border, height: 28, width: 1 },
  settingsList: { marginTop: 4 },
  settingsDivider: { height: 1, backgroundColor: colors.border },
  settingsRow: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    minHeight: 52,
    justifyContent: "space-between",
  },
  settingsRowLeft: { alignItems: "center", flexDirection: "row", gap: 10 },
  settingsLabel: { fontSize: 15, color: colors.text },
  settingsValue: { fontSize: 13, color: colors.textSecondary },
});
