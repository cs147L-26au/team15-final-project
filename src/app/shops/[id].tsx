import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from "react-native";

import { Button, ErrorMessage, FullScreenLoader } from "../../components/ui";
import ShopCover from "../../components/ShopCover";
import type { Shop, Tables } from "../../lib/database.types";
import { setShopPublished } from "../../lib/manage-shop";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../providers/AuthProvider";

export default function ShopDetailScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const shopId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user } = useAuth();
  const [shop, setShop] = useState<Shop | null>(null);
  const [pickup, setPickup] = useState<Tables<"pickup_locations"> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishing, setIsPublishing] = useState(false);

  const loadShop = useCallback(async () => {
    if (!shopId || !user) {
      setError("This shop could not be found.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setPickup(null);
    const { data, error: queryError } = await supabase
      .from("shops")
      .select("*")
      .eq("id", shopId)
      .maybeSingle();

    if (queryError) {
      setError(queryError.message);
      setShop(null);
    } else if (!data) {
      setError("This shop does not exist or you do not have access to it.");
      setShop(null);
    } else {
      setShop(data);
      if (data.pickup_location_id) {
        const { data: location, error: locationError } = await supabase
          .from("pickup_locations").select("*").eq("id", data.pickup_location_id).maybeSingle();
        if (locationError) setError("The shop loaded, but its pickup location could not be loaded. Try again.");
        else setPickup(location);
      }
    }
    setIsLoading(false);
  }, [shopId, user]);

  // Reload on focus so edits made on the Edit shop screen show up.
  useFocusEffect(
    useCallback(() => {
      void loadShop();
    }, [loadShop]),
  );

  async function changePublished(published: boolean) {
    if (!shop || shop.user_id !== user?.id || isPublishing) return;
    setIsPublishing(true);
    setError(null);
    try {
      setShop(await setShopPublished(supabase, shop, published));
      if (pickup) setPickup({ ...pickup, is_public: published });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not update this shop. Please try again.");
    } finally {
      setIsPublishing(false);
    }
  }

  function confirmUnpublish() {
    Alert.alert(
      "Unpublish this shop?",
      "Other Selli users will no longer see it. You can publish it again anytime.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Unpublish", style: "destructive", onPress: () => void changePublished(false) },
      ],
    );
  }

  if (isLoading && !shop) {
    return <FullScreenLoader label="Loading shop…" />;
  }

  if (!shop) {
    return (
      <View style={styles.centerState}>
        <ErrorMessage message={error ?? "This shop could not be found."} />
        <Button onPress={() => void loadShop()} variant="secondary">
          Try again
        </Button>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {error ? <ErrorMessage message={error} /> : null}
      {shop.user_id === user?.id ? <View
        accessibilityLabel={shop.is_published ? "Published. Visible to everyone signed in to Selli." : "Draft. Only you can see this shop."}
        style={[styles.statusCard, shop.is_published ? styles.statusPublished : styles.statusDraft]}
      >
        <View style={styles.statusRow}>
          <View style={[styles.statusDot, shop.is_published ? styles.dotPublished : styles.dotDraft]} />
          <Text style={styles.statusTitle}>{shop.is_published ? "Published" : "Draft"}</Text>
        </View>
        <Text style={styles.statusText}>
          {shop.is_published
            ? "Visible to everyone signed in to Selli, including its pickup location."
            : "Only you can see this shop. Publish it when you are ready for buyers."}
        </Text>
        <View style={styles.actionsRow}>
          <View style={styles.actionFlex}>
            <Button
              loading={isPublishing}
              onPress={() => (shop.is_published ? confirmUnpublish() : void changePublished(true))}
              variant={shop.is_published ? "secondary" : "primary"}
            >
              {shop.is_published ? "Unpublish" : "Publish shop"}
            </Button>
          </View>
          <View style={styles.actionFlex}>
            <Button
              disabled={isPublishing}
              onPress={() => router.push({ pathname: "/edit-shop", params: { id: shop.id } })}
              variant="secondary"
            >
              Edit shop
            </Button>
          </View>
        </View>
        {shop.is_published ? <Button variant="secondary" onPress={() => router.dismissTo({ pathname: "/(tabs)/map", params: { shopId: shop.id } })}>View on campus map</Button> : null}
      </View> : null}
      {shop.cover_image_path ? <ShopCover path={shop.cover_image_path} name={shop.name} style={styles.cover} /> : null}
      <View style={styles.card}>
        <Text style={styles.label}>SHOP NAME</Text>
        <Text style={styles.name}>{shop.name}</Text>
        <View style={styles.divider} />
        <Text style={styles.label}>DESCRIPTION</Text>
        <Text style={styles.description}>
          {shop.description || "No description provided."}
        </Text>
        {pickup ? <>
          <View style={styles.divider} />
          <Text style={styles.label}>PICKUP LOCATION</Text>
          <Text style={styles.description}>{pickup.label}</Text>
          <Text style={styles.description}>{pickup.address}</Text>
          {pickup.instructions ? <Text style={styles.description}>{pickup.instructions}</Text> : null}
          <Text style={styles.createdAt}>Location search © MapTiler © OpenStreetMap contributors</Text>
          <Button variant="secondary" onPress={() => {
            const destination = pickup.latitude !== null && pickup.longitude !== null
              ? `${pickup.latitude},${pickup.longitude}` : pickup.address;
            void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`)
              .catch(() => setError("Could not open Maps. Please try again."));
          }}>Open in Maps</Button>
        </> : null}
      </View>
      <Text style={styles.createdAt}>
        Created {new Date(shop.created_at).toLocaleDateString()}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: "#faf9fc", flex: 1 },
  content: { gap: 12, padding: 20 },
  cover: { height: 200, borderRadius: 14 },
  centerState: {
    backgroundColor: "#faf9fc",
    flex: 1,
    gap: 14,
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "#fff",
    borderColor: "#e8e5eb",
    borderRadius: 14,
    borderWidth: 1,
    padding: 20,
  },
  label: { color: "#7c3aed", fontSize: 12, fontWeight: "800", letterSpacing: 1.2 },
  name: { color: "#171717", fontSize: 28, fontWeight: "800", marginTop: 7 },
  divider: { backgroundColor: "#eeeaf1", height: 1, marginVertical: 22 },
  description: { color: "#525252", fontSize: 16, lineHeight: 24, marginTop: 7 },
  createdAt: { color: "#737373", fontSize: 13, textAlign: "center" },
  statusCard: { borderRadius: 14, borderWidth: 1, gap: 8, padding: 16 },
  statusPublished: { backgroundColor: "#ECFDF3", borderColor: "#ABEFC6" },
  statusDraft: { backgroundColor: "#F7F7F7", borderColor: "#E0E0E0" },
  statusRow: { alignItems: "center", flexDirection: "row", gap: 8 },
  statusDot: { borderRadius: 4, height: 8, width: 8 },
  dotPublished: { backgroundColor: "#17B26A" },
  dotDraft: { backgroundColor: "#A8A8A8" },
  statusTitle: { color: "#111111", fontSize: 15, fontWeight: "700" },
  statusText: { color: "#5C5C5C", fontSize: 13, lineHeight: 19 },
  actionsRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  actionFlex: { flex: 1 },
});
