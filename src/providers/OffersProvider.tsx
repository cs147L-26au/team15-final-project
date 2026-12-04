import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import { signImagePaths } from "../lib/collections";
import { fetchMyOffers, needsAction, offerImagePath, type OfferSummary } from "../lib/offers";
import { PREVIEW_OFFERS, PREVIEW_YOU, UI_FIXTURES } from "../lib/preview-data";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { useAuth } from "./AuthProvider";

type OffersContextValue = {
  offers: OfferSummary[];
  /** Offers waiting on you: your turn to answer, or a step to check off. Drives the header badge. */
  actionCount: number;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  /**
   * Whose side the screens show: the signed-in user, or the sample "You" in a fixture
   * build's guest preview. Null when signed out.
   */
  viewerId: string | null;
  /** True when the offers are development fixtures: actions should prompt sign-in instead. */
  isFixture: boolean;
};

const OffersContext = createContext<OffersContextValue | undefined>(undefined);

/** Your offers, loaded once and shared by the header badge, the Offers screen and listing pages. */
export function OffersProvider({ children }: PropsWithChildren) {
  const { isGuest, user } = useAuth();
  const isFixture = !user && isGuest && UI_FIXTURES;
  const userId = user?.id ?? (isFixture ? PREVIEW_YOU : null);
  const [offers, setOffers] = useState<OfferSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (isFixture) {
      setOffers(PREVIEW_OFFERS);
      return;
    }
    if (!userId || !isSupabaseConfigured) {
      setOffers([]);
      return;
    }
    setIsLoading(true);
    try {
      const mine = await fetchMyOffers(supabase);
      // One signed photo per listing, so offer and purchase rows can show what they're for.
      const urls = await signImagePaths(supabase, mine.map(offerImagePath));
      setOffers(
        mine.map((o) =>
          o.listing ? { ...o, listing: { ...o.listing, imageUrl: urls.get(offerImagePath(o) ?? "") ?? null } } : o,
        ),
      );
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your offers.");
    } finally {
      setIsLoading(false);
    }
  }, [userId, isFixture]);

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
      viewerId: userId,
      isFixture,
    }),
    [offers, userId, isLoading, error, refresh, isFixture],
  );

  return <OffersContext.Provider value={value}>{children}</OffersContext.Provider>;
}

export function useOffers() {
  const context = useContext(OffersContext);
  if (!context) throw new Error("useOffers must be used inside OffersProvider");
  return context;
}
