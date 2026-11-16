import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button, ErrorMessage, FullScreenLoader } from "../../components/ui";
import type { Shop } from "../../lib/database.types";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../providers/AuthProvider";

export default function ShopDetailScreen() {
  const params = useLocalSearchParams<{ id: string | string[] }>();
  const shopId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user } = useAuth();
  const [shop, setShop] = useState<Shop | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadShop = useCallback(async () => {
    if (!shopId || !user) {
      setError("This shop could not be found.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from("shops")
      .select("*")
      .eq("id", shopId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (queryError) {
      setError(queryError.message);
      setShop(null);
    } else if (!data) {
      setError("This shop does not exist or you do not have access to it.");
      setShop(null);
    } else {
      setShop(data);
    }
    setIsLoading(false);
  }, [shopId, user]);

  useEffect(() => {
    void loadShop();
  }, [loadShop]);

  if (isLoading) {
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
    <View style={styles.content}>
      {error ? <ErrorMessage message={error} /> : null}
      <View style={styles.card}>
        <Text style={styles.label}>SHOP NAME</Text>
        <Text style={styles.name}>{shop.name}</Text>
        <View style={styles.divider} />
        <Text style={styles.label}>DESCRIPTION</Text>
        <Text style={styles.description}>
          {shop.description || "No description provided."}
        </Text>
      </View>
      <Text style={styles.createdAt}>
        Created {new Date(shop.created_at).toLocaleDateString()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { backgroundColor: "#faf9fc", flex: 1, gap: 12, padding: 20 },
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
});
