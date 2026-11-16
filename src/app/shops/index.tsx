import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Button, ErrorMessage } from "../../components/ui";
import type { Shop } from "../../lib/database.types";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../providers/AuthProvider";

export default function MyShopsScreen() {
  const { user } = useAuth();
  const [shops, setShops] = useState<Shop[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const loadShops = useCallback(
    async (refresh = false) => {
      if (!user) return;

      refresh ? setIsRefreshing(true) : setIsLoading(true);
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
      setIsLoading(false);
      setIsRefreshing(false);
    },
    [user],
  );

  useFocusEffect(
    useCallback(() => {
      void loadShops();
    }, [loadShops]),
  );

  async function signOut() {
    setIsSigningOut(true);
    setError(null);
    const { error: signOutError } = await supabase.auth.signOut();
    setIsSigningOut(false);

    if (signOutError) {
      setError(signOutError.message);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headingText}>
          <Text style={styles.eyebrow}>SELLI</Text>
          <Text style={styles.title}>My Shops</Text>
          <Text numberOfLines={1} style={styles.email}>
            {user?.email}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={isSigningOut}
          onPress={() => void signOut()}
          style={styles.signOutButton}
        >
          {isSigningOut ? (
            <ActivityIndicator color="#6d28d9" />
          ) : (
            <Text style={styles.signOutText}>Sign out</Text>
          )}
        </Pressable>
      </View>

      <View style={styles.body}>
        {error ? <ErrorMessage message={error} /> : null}
        <Button onPress={() => router.push("/create-shop")}>Create a shop</Button>

        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator color="#6d28d9" size="large" />
            <Text style={styles.stateText}>Loading your shops…</Text>
          </View>
        ) : (
          <FlatList
            contentContainerStyle={shops.length ? styles.list : styles.emptyList}
            data={shops}
            keyExtractor={(shop) => shop.id}
            ListEmptyComponent={
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No shops yet</Text>
                <Text style={styles.stateText}>
                  Create your first shop to see it here.
                </Text>
              </View>
            }
            refreshControl={
              <RefreshControl
                onRefresh={() => void loadShops(true)}
                refreshing={isRefreshing}
                tintColor="#6d28d9"
              />
            }
            style={styles.shopList}
            renderItem={({ item }) => (
              <Pressable
                accessibilityHint="Opens shop details"
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: "/shops/[id]", params: { id: item.id } })
                }
                style={({ pressed }) => [styles.shopCard, pressed && styles.pressed]}
              >
                <Text style={styles.shopName}>{item.name}</Text>
                <Text numberOfLines={2} style={styles.shopDescription}>
                  {item.description || "No description"}
                </Text>
                <Text style={styles.openLabel}>View shop →</Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: "#faf9fc", flex: 1 },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  headingText: { flex: 1 },
  eyebrow: { color: "#6d28d9", fontSize: 12, fontWeight: "800", letterSpacing: 1.5 },
  title: { color: "#171717", fontSize: 32, fontWeight: "800", marginTop: 2 },
  email: { color: "#737373", fontSize: 14, marginTop: 4 },
  signOutButton: { minHeight: 44, paddingHorizontal: 4, paddingVertical: 12 },
  signOutText: { color: "#6d28d9", fontSize: 15, fontWeight: "700" },
  body: { flex: 1, gap: 14, paddingHorizontal: 20 },
  centerState: { alignItems: "center", flex: 1, gap: 10, justifyContent: "center" },
  stateText: { color: "#737373", fontSize: 15, lineHeight: 22, textAlign: "center" },
  shopList: { flex: 1 },
  list: { gap: 12, paddingBottom: 28, paddingTop: 4 },
  emptyList: { flexGrow: 1, justifyContent: "center" },
  emptyCard: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderColor: "#e8e5eb",
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    padding: 30,
  },
  emptyTitle: { color: "#262626", fontSize: 19, fontWeight: "700" },
  shopCard: {
    backgroundColor: "#fff",
    borderColor: "#e8e5eb",
    borderRadius: 12,
    borderWidth: 1,
    gap: 7,
    padding: 18,
  },
  pressed: { opacity: 0.7 },
  shopName: { color: "#171717", fontSize: 19, fontWeight: "700" },
  shopDescription: { color: "#666", fontSize: 15, lineHeight: 21 },
  openLabel: { color: "#6d28d9", fontSize: 14, fontWeight: "700", marginTop: 5 },
});
