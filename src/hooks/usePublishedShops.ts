import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { loadPublishedShops, type PublishedShop } from "../lib/map-shops";
import { supabase } from "../lib/supabase";

export function usePublishedShops(userId: string | undefined) {
  const [snapshot, setSnapshot] = useState<{ userId: string; shops: PublishedShop[] } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const refreshRef = useRef<() => void>(() => {});

  useFocusEffect(useCallback(() => {
    if (!userId) return;
    let active = true;
    let request: AbortController | null = null;
    let busy = false;
    async function refresh() {
      if (!active || busy || AppState.currentState !== "active") return;
      busy = true;
      setIsLoading(true);
      request = new AbortController();
      const timeout = setTimeout(() => request?.abort(), 15000);
      try {
        const shops = await loadPublishedShops(supabase, request.signal);
        if (!active) return;
        setSnapshot({ userId: userId!, shops });
        setUpdatedAt(new Date());
        setError(null);
      } catch {
        if (active) setError("Could not refresh shops. Check your connection and try again.");
      } finally {
        clearTimeout(timeout);
        busy = false;
        if (active) setIsLoading(false);
      }
    }
    refreshRef.current = () => { void refresh(); };
    void refresh();
    // Poll only while this tab is focused and the app is active. No Realtime
    // publication/database configuration is required for new/unpublished pins.
    const interval = setInterval(() => { void refresh(); }, 20000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => {
      active = false;
      request?.abort();
      clearInterval(interval);
      subscription.remove();
      refreshRef.current = () => {};
    };
  }, [userId]));

  return {
    shops: snapshot && snapshot.userId === userId ? snapshot.shops : [],
    isLoading,
    error,
    updatedAt: snapshot?.userId === userId ? updatedAt : null,
    refresh: useCallback(() => refreshRef.current(), []),
  };
}
