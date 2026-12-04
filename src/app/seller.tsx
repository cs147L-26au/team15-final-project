import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import Avatar from "../components/Avatar";
import { useGuestSignIn } from "../components/GuestPreviewBanner";
import ListingCard, { type ListingCardData } from "../components/ListingCard";
import ReportSheet from "../components/ReportSheet";
import ScreenHeader from "../components/ScreenHeader";
import { ErrorMessage } from "../components/ui";
import type { Status } from "../lib/listing-display";
import { formatPaymentSummary } from "../lib/payment-methods";
import { isPreviewId, PREVIEW_LISTINGS, PREVIEW_YOU, previewPostedAt, previewSeller } from "../lib/preview-data";
import { getAvatarUrl } from "../lib/profile";
import { supabase } from "../lib/supabase";
import { type Colors, fontSize } from "../theme";
import { useAuth } from "../providers/AuthProvider";
import { useTheme, useThemedStyles } from "../providers/ThemeProvider";

const STATUS_LABEL: Record<string, Status> = { available: "Available", reserved: "Reserved", sold: "Sold" };
// For sale first, then on hold, then sold; newest first within each.
const STATUS_ORDER: Record<string, number> = { available: 0, reserved: 1, sold: 2 };

type SellerListing = ListingCardData & { status: string; createdAt: string };

type Seller = {
  name: string;
  avatarUrl: string | null;
  memberSince: string | null;
  payment: string | null;
};

type ListingRow = {
  id: string;
  name: string;
  price_cents: number;
  status: string;
  created_at: string;
  listing_images: { storage_path: string; position: number }[] | null;
  listing_tags: { tags: { name: string } | null }[] | null;
};

function sortListings(listings: SellerListing[]) {
  return [...listings].sort(
    (a, b) =>
      (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3) || b.createdAt.localeCompare(a.createdAt),
  );
}

function monthYear(iso: string | null | undefined) {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

/** A seller's public page: who they are and everything they've listed. Opened with `?id=<user id>`. */
export default function SellerScreen() {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user } = useAuth();
  const [seller, setSeller] = useState<Seller | null>(null);
  const [listings, setListings] = useState<SellerListing[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const { promptSignIn } = useGuestSignIn();

  const isPreview = isPreviewId(id) || id === PREVIEW_YOU;
  const isYou = isPreview ? id === PREVIEW_YOU : Boolean(user && user.id === id);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      async function load() {
        if (!id) {
          setIsLoading(false);
          return;
        }
        setError(null);

        if (isPreview) {
          const sample = previewSeller(id);
          setSeller({
            name: sample?.name ?? "You",
            avatarUrl: null,
            memberSince: null,
            payment: sample ? formatPaymentSummary(sample.paymentMethods, sample.venmoUsername) : null,
          });
          setListings(
            sortListings(
              PREVIEW_LISTINGS.filter((l) => l.sellerId === id).map((l) => ({
                id: l.id,
                name: l.name,
                priceCents: l.priceCents,
                status: l.status,
                statusLabel: STATUS_LABEL[l.status],
                tags: l.tags,
                imageUrl: null,
                createdAt: previewPostedAt(l),
              })),
            ),
          );
          setIsLoading(false);
          return;
        }

        const [profileRes, listingsRes, savedRes] = await Promise.all([
          // "*" so optional payment columns are read when present.
          supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
          supabase
            .from("listings")
            .select("id, name, price_cents, status, created_at, listing_images(storage_path, position), listing_tags(tags(name))")
            .eq("user_id", id)
            .not("published_at", "is", null),
          user ? supabase.from("saved_items").select("listing_id").eq("user_id", user.id) : Promise.resolve({ data: null }),
        ]);
        if (cancelled) return;

        if (profileRes.error || listingsRes.error) {
          setError("Could not load this seller. Check your connection and try again.");
          setIsLoading(false);
          return;
        }
        const profile = profileRes.data;
        if (!profile) {
          setSeller(null);
          setIsLoading(false);
          return;
        }

        const rows = (listingsRes.data ?? []) as unknown as ListingRow[];
        const firstPaths = rows.map(
          (l) => [...(l.listing_images ?? [])].sort((a, b) => a.position - b.position)[0]?.storage_path ?? null,
        );
        const toSign = firstPaths.filter((p): p is string => Boolean(p));
        const urlByPath = new Map<string, string>();
        if (toSign.length > 0) {
          const { data: signed } = await supabase.storage.from("marketplace-media").createSignedUrls(toSign, 3600);
          signed?.forEach((s) => {
            if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
          });
        }
        const avatarUrl = profile.avatar_path ? await getAvatarUrl(profile.avatar_path).catch(() => null) : null;
        if (cancelled) return;

        setSeller({
          name: profile.display_name,
          avatarUrl,
          memberSince: monthYear(profile.created_at),
          payment: formatPaymentSummary(profile.payment_methods ?? [], profile.venmo_username ?? null, profile.preferred_payment ?? null),
        });
        setListings(
          sortListings(
            rows.map((l, i) => ({
              id: l.id,
              name: l.name,
              priceCents: l.price_cents,
              status: l.status,
              statusLabel: STATUS_LABEL[l.status] ?? "Available",
              tags: (l.listing_tags ?? []).map((t) => t.tags?.name).filter((n): n is string => Boolean(n)),
              imageUrl: firstPaths[i] ? urlByPath.get(firstPaths[i]!) ?? null : null,
              createdAt: l.created_at,
            })),
          ),
        );
        if (savedRes.data) setSavedIds(new Set(savedRes.data.map((r) => r.listing_id)));
        setIsLoading(false);
      }

      void load();
      return () => {
        cancelled = true;
      };
    }, [id, isPreview, user]),
  );

  const forSale = listings.filter((l) => l.status !== "sold").length;
  const sold = listings.length - forSale;
  const firstName = seller?.name.split(" ")[0] ?? "This seller";

  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <ScreenHeader backTo="/(tabs)" inset title={isYou ? "Your seller page" : "Seller"} />
      <ScrollView contentContainerStyle={styles.content}>
        {isLoading ? (
          <ActivityIndicator color={colors.text} style={styles.loader} />
        ) : error ? (
          <ErrorMessage message={error} />
        ) : !seller ? (
          <View style={styles.empty}>
            <Ionicons color={colors.textSecondary} name="person-outline" size={32} />
            <Text accessibilityRole="header" style={styles.emptyTitle}>This seller isn't on Selli anymore</Text>
          </View>
        ) : (
          <>
            <View accessible style={styles.profile}>
              <Avatar name={seller.name} size={80} uri={seller.avatarUrl} />
              <Text accessibilityRole="header" style={styles.name}>{seller.name}</Text>
              {seller.memberSince ? <Text style={styles.meta}>On Selli since {seller.memberSince}</Text> : null}
              <Text style={styles.meta}>
                {forSale} for sale{sold > 0 ? ` · ${sold} sold` : ""}
              </Text>
              {seller.payment ? (
                <View style={styles.paymentLine}>
                  <Ionicons color={colors.textSecondary} name="wallet-outline" size={14} />
                  <Text style={styles.meta}>Accepts {seller.payment}</Text>
                </View>
              ) : null}
            </View>

            {isYou ? (
              <Text style={styles.note}>This is how buyers see you when they tap your name on a listing.</Text>
            ) : null}

            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {isYou ? "Your listings" : `${firstName}'s listings`}
            </Text>
            {listings.length === 0 ? (
              <Text style={styles.meta}>{isYou ? "You haven't posted anything yet." : `${firstName} has nothing listed right now.`}</Text>
            ) : (
              <View style={styles.grid}>
                {listings.map((l) => (
                  <ListingCard initialSaved={savedIds.has(l.id)} key={l.id} listing={l} showSave={!isYou && !isPreview} />
                ))}
              </View>
            )}

            {!isYou ? (
              <TouchableOpacity
                accessibilityHint={`Tell the Selli team ${firstName} broke the community norms`}
                accessibilityRole="button"
                onPress={() => (isPreview ? promptSignIn("report sellers") : setIsReportOpen(true))}
                style={styles.reportBtn}
              >
                <Ionicons color={colors.textSecondary} name="flag-outline" size={16} />
                <Text style={styles.reportText}>Report {firstName}</Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </ScrollView>
      {id && !isYou ? (
        <ReportSheet
          onClose={() => setIsReportOpen(false)}
          subject={{ userId: id }}
          subjectLabel={firstName}
          visible={isReportOpen}
        />
      ) : null}
    </SafeAreaView>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 12, paddingBottom: 40 },
  loader: { marginTop: 40 },
  profile: { alignItems: "center", gap: 4, paddingVertical: 8 },
  name: { color: colors.text, fontSize: 22, fontWeight: "700", marginTop: 8, textAlign: "center" },
  meta: { color: colors.textSecondary, fontSize: fontSize.caption, lineHeight: 19, textAlign: "center" },
  paymentLine: { alignItems: "center", flexDirection: "row", gap: 6 },
  note: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 12,
    color: colors.textSecondary,
    fontSize: fontSize.caption,
    lineHeight: 19,
    padding: 12,
  },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: "600", marginTop: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  reportBtn: { alignItems: "center", alignSelf: "flex-start", flexDirection: "row", gap: 6, marginTop: 12, minHeight: 44 },
  reportText: { color: colors.textSecondary, fontSize: 14, textDecorationLine: "underline" },
  empty: { alignItems: "center", gap: 8, marginTop: 40 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: "600", textAlign: "center" },
});
