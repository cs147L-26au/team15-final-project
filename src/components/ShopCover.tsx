import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, TouchableOpacity, View, type StyleProp, type ViewStyle } from "react-native";

import { SHOP_MEDIA_BUCKET } from "../lib/create-shop";
import { supabase } from "../lib/supabase";

type Props = { path: string; name: string; style?: StyleProp<ViewStyle> };

export default function ShopCover({ path, name, style }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    setUrl(null);
    setFailed(false);
    // The bucket is private. Sign a fresh URL whenever this screen gains focus.
    void supabase.storage.from(SHOP_MEDIA_BUCKET).createSignedUrl(path, 3600)
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data?.signedUrl) setFailed(true);
        else setUrl(data.signedUrl);
      }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [path, attempt]));

  return (
    <View style={[styles.cover, style]}>
      {failed ? (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Retry loading cover photo for ${name}`} style={styles.retry} onPress={() => setAttempt((value) => value + 1)}>
          <Text style={styles.retryText}>Photo unavailable · Tap to retry</Text>
        </TouchableOpacity>
      ) : url ? (
        <Image source={{ uri: url }} accessibilityLabel={`Cover photo for ${name}`} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} />
      ) : <ActivityIndicator accessibilityLabel="Loading shop cover photo" color="#5C5C5C" />}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { height: 180, backgroundColor: "#F1F1F1", overflow: "hidden", alignItems: "center", justifyContent: "center" },
  retry: { minHeight: 44, padding: 8, justifyContent: "center" },
  retryText: { color: "#5C5C5C", fontSize: 13, textAlign: "center" },
});
