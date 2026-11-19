import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";

import {
  ACCESSIBILITY_STORAGE_KEY,
  type AccessibilityPreferences,
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  parseAccessibilityPreferences,
  resolveReduceMotion,
} from "../lib/accessibility";

type AccessibilityContextValue = {
  preferences: AccessibilityPreferences;
  setPreferences: (next: Partial<AccessibilityPreferences>) => void;
  /** True when the phone or the app asks for less motion. */
  reduceMotion: boolean;
  systemReduceMotion: boolean;
  screenReaderEnabled: boolean;
  /** Speaks a short confirmation when a screen reader is on (and announcements are enabled). */
  announce: (message: string) => void;
};

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function useSystemFlag(
  read: () => Promise<boolean>,
  event: "reduceMotionChanged" | "screenReaderChanged",
) {
  const [value, setValue] = useState(false);
  useEffect(() => {
    let active = true;
    read().then((enabled) => active && setValue(enabled)).catch(() => undefined);
    const subscription = AccessibilityInfo.addEventListener(event, (enabled: boolean) => setValue(enabled));
    return () => {
      active = false;
      subscription.remove();
    };
    // read and event are constant for each call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return value;
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferencesState] = useState<AccessibilityPreferences>(DEFAULT_ACCESSIBILITY_PREFERENCES);
  const systemReduceMotion = useSystemFlag(() => AccessibilityInfo.isReduceMotionEnabled(), "reduceMotionChanged");
  const screenReaderEnabled = useSystemFlag(() => AccessibilityInfo.isScreenReaderEnabled(), "screenReaderChanged");
  const changedBeforeLoad = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(ACCESSIBILITY_STORAGE_KEY)
      .then((raw) => {
        // Don't let a slow read overwrite a choice made in the meantime.
        if (!changedBeforeLoad.current) setPreferencesState(parseAccessibilityPreferences(raw));
      })
      .catch(() => undefined);
  }, []);

  const setPreferences = useCallback((next: Partial<AccessibilityPreferences>) => {
    changedBeforeLoad.current = true;
    setPreferencesState((current) => {
      const merged = { ...current, ...next };
      AsyncStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(merged)).catch(() => undefined);
      return merged;
    });
  }, []);

  const announce = useCallback(
    (message: string) => {
      if (!message || !screenReaderEnabled || !preferences.announcements) return;
      AccessibilityInfo.announceForAccessibility(message);
    },
    [screenReaderEnabled, preferences.announcements],
  );

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      preferences,
      setPreferences,
      reduceMotion: resolveReduceMotion(preferences.motion, systemReduceMotion),
      systemReduceMotion,
      screenReaderEnabled,
      announce,
    }),
    [preferences, setPreferences, systemReduceMotion, screenReaderEnabled, announce],
  );

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

const FALLBACK: AccessibilityContextValue = {
  preferences: DEFAULT_ACCESSIBILITY_PREFERENCES,
  setPreferences: () => undefined,
  reduceMotion: false,
  systemReduceMotion: false,
  screenReaderEnabled: false,
  announce: () => undefined,
};

export function useAccessibility(): AccessibilityContextValue {
  return useContext(AccessibilityContext) ?? FALLBACK;
}

/** Sheet animation that respects Reduce Motion: slide normally, fade when reduced. */
export function useSheetAnimation(): "slide" | "fade" {
  return useAccessibility().reduceMotion ? "fade" : "slide";
}
