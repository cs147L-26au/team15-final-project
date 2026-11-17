import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AppState, Platform } from "react-native";

import { isSupabaseConfigured, supabase } from "../lib/supabase";

type AuthContextValue = {
  continueAsGuest: () => Promise<void>;
  exitGuest: () => Promise<void>;
  isGuest: boolean;
  isLoading: boolean;
  session: Session | null;
  user: User | null;
};

const GUEST_MODE_STORAGE_KEY = "@selli/guest-mode";
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const authListener = isSupabaseConfigured
      ? supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (!isMounted) return;

          setSession(nextSession);
          if (nextSession) {
            setIsGuest(false);
            void AsyncStorage.removeItem(GUEST_MODE_STORAGE_KEY);
          }
        }).data
      : null;
    const appStateListener =
      Platform.OS === "web" || !isSupabaseConfigured
        ? null
        : AppState.addEventListener("change", (state) => {
            if (state === "active") {
              supabase.auth.startAutoRefresh();
            } else {
              supabase.auth.stopAutoRefresh();
            }
          });

    if (
      isSupabaseConfigured &&
      Platform.OS !== "web" &&
      AppState.currentState === "active"
    ) {
      supabase.auth.startAutoRefresh();
    }

    async function initializeAuth() {
      const [storedGuestMode, sessionResult] = await Promise.all([
        AsyncStorage.getItem(GUEST_MODE_STORAGE_KEY),
        isSupabaseConfigured
          ? supabase.auth.getSession()
          : Promise.resolve({ data: { session: null }, error: null }),
      ]);
      if (!isMounted) return;

      if (sessionResult.error) {
        console.warn("Unable to restore Supabase session:", sessionResult.error.message);
      }
      setSession(sessionResult.data.session);
      setIsGuest(!sessionResult.data.session && storedGuestMode === "true");
      setIsLoading(false);
    }

    void initializeAuth();

    return () => {
      isMounted = false;
      appStateListener?.remove();
      authListener?.subscription.unsubscribe();
      if (isSupabaseConfigured && Platform.OS !== "web") {
        supabase.auth.stopAutoRefresh();
      }
    };
  }, []);

  const continueAsGuest = useCallback(async () => {
    await AsyncStorage.setItem(GUEST_MODE_STORAGE_KEY, "true");
    setIsGuest(true);
  }, []);

  const exitGuest = useCallback(async () => {
    await AsyncStorage.removeItem(GUEST_MODE_STORAGE_KEY);
    setIsGuest(false);
  }, []);

  const value = useMemo(
    () => ({
      continueAsGuest,
      exitGuest,
      isGuest,
      isLoading,
      session,
      user: session?.user ?? null,
    }),
    [continueAsGuest, exitGuest, isGuest, isLoading, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
