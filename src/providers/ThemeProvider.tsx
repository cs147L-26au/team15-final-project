import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Appearance, useColorScheme } from "react-native";

import {
  APPEARANCE_STORAGE_KEY,
  type AppearancePreference,
  type ColorScheme,
  parseAppearance,
  resolveScheme,
} from "../lib/appearance";
import { type Colors, darkColors, lightColors } from "../theme";

type ThemeContextValue = {
  colors: Colors;
  scheme: ColorScheme;
  /** What the person chose in Settings: Light, Dark, or System. */
  preference: AppearancePreference;
  setPreference: (next: AppearancePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Light or dark colors for the whole app, following the choice in Settings → Appearance. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<AppearancePreference>("system");
  const systemScheme = useColorScheme();

  useEffect(() => {
    AsyncStorage.getItem(APPEARANCE_STORAGE_KEY)
      .then((stored) => setPreferenceState(parseAppearance(stored)))
      .catch(() => undefined);
  }, []);

  // Native pieces (alerts, keyboards, the share sheet) follow a forced choice too.
  // "unspecified" hands control back to the phone's setting.
  useEffect(() => {
    try {
      Appearance.setColorScheme(preference === "system" ? "unspecified" : preference);
    } catch {
      // Older React Native versions: native pieces just follow the phone.
    }
  }, [preference]);

  const setPreference = useCallback((next: AppearancePreference) => {
    setPreferenceState(next);
    AsyncStorage.setItem(APPEARANCE_STORAGE_KEY, next).catch(() => undefined);
  }, []);

  // With a forced choice, useColorScheme reports that choice; with System, the phone's.
  const scheme = resolveScheme(preference, systemScheme);
  const value = useMemo(
    () => ({ colors: scheme === "dark" ? darkColors : lightColors, scheme, preference, setPreference }),
    [scheme, preference, setPreference],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}

// One stylesheet per factory and scheme, built on first use and reused after.
const styleCache = new WeakMap<object, Partial<Record<ColorScheme, unknown>>>();

/** Styles for the current theme from a `(colors) => StyleSheet.create(...)` factory. */
export function useThemedStyles<T>(factory: (colors: Colors) => T): T {
  const { colors, scheme } = useTheme();
  let entry = styleCache.get(factory);
  if (!entry) {
    entry = {};
    styleCache.set(factory, entry);
  }
  if (!entry[scheme]) entry[scheme] = factory(colors);
  return entry[scheme] as T;
}
