import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";
import { loadPickupSpots, type PickupSpot } from "../lib/pickup-spots";
import { supabase } from "../lib/supabase";

/** Public pickup spots with items for sale, refreshed while the Map tab is open. */
export function usePickupSpots(userId: string | undefined) {
  const [snapshot, setSnapshot] = useState<{ userId: string; spots: PickupSpot[] } | null>(null);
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
        const spots = await loadPickupSpots(supabase, request.signal);
        if (!active) return;
        setSnapshot({ userId: userId!, spots });
        setUpdatedAt(new Date());
        setError(null);
      } catch {
        if (active) setError("Could not refresh pickup spots. Check your connection and try again.");
      } finally {
        clearTimeout(timeout);
        busy = false;
        if (active) setIsLoading(false);
      }
    }
    refreshRef.current = () => { void refresh(); };
    void refresh();
    // Poll only while this tab is focused and the app is active. No Realtime
    // publication/database configuration is required for new or sold items.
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
    spots: snapshot && snapshot.userId === userId ? snapshot.spots : [],
    isLoading,
    error,
    updatedAt: snapshot?.userId === userId ? updatedAt : null,
    refresh: useCallback(() => refreshRef.current(), []),
  };
}
