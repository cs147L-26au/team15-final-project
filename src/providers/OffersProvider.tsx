import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import { fetchMyOffers, needsAction, type OfferSummary } from "../lib/offers";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { useAuth } from "./AuthProvider";

type OffersContextValue = {
  offers: OfferSummary[];
  /** Offers waiting on you: your turn to answer, or a step to check off. Drives the header badge. */
  actionCount: number;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const OffersContext = createContext<OffersContextValue | undefined>(undefined);

/** Your offers, loaded once and shared by the header badge, the Offers screen and listing pages. */
export function OffersProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [offers, setOffers] = useState<OfferSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId || !isSupabaseConfigured) {
      setOffers([]);
      return;
    }
    setIsLoading(true);
    try {
      setOffers(await fetchMyOffers(supabase));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your offers.");
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // Load on sign-in and whenever the app comes back to the foreground.
  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const value = useMemo(
    () => ({
      offers,
      actionCount: offers.filter((o) => needsAction(o, userId)).length,
      isLoading,
      error,
      refresh,
    }),
    [offers, userId, isLoading, error, refresh],
  );

  return <OffersContext.Provider value={value}>{children}</OffersContext.Provider>;
}

export function useOffers() {
  const context = useContext(OffersContext);
  if (!context) throw new Error("useOffers must be used inside OffersProvider");
  return context;
}
