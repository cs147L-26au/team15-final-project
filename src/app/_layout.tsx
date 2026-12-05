import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { AccessibilityProvider, useAccessibility } from "../providers/AccessibilityProvider";
import DealMomentHost from "../components/DealMoment";
import PushNotificationsBridge from "../components/PushNotificationsBridge";
import { AuthProvider } from "../providers/AuthProvider";
import { OffersProvider } from "../providers/OffersProvider";
import { ProfileProvider } from "../providers/ProfileProvider";
import { ThemeProvider, useTheme } from "../providers/ThemeProvider";

// Keep the splash screen up until Plus Jakarta Sans has loaded, so text never jumps fonts.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

const BRAND_FONTS = {
  PlusJakartaSans_400Regular: require("../../assets/fonts/PlusJakartaSans_400Regular.ttf"),
  PlusJakartaSans_500Medium: require("../../assets/fonts/PlusJakartaSans_500Medium.ttf"),
  PlusJakartaSans_600SemiBold: require("../../assets/fonts/PlusJakartaSans_600SemiBold.ttf"),
  PlusJakartaSans_700Bold: require("../../assets/fonts/PlusJakartaSans_700Bold.ttf"),
  PlusJakartaSans_800ExtraBold: require("../../assets/fonts/PlusJakartaSans_800ExtraBold.ttf"),
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(BRAND_FONTS);
  const ready = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  // If the fonts fail to load, the app still opens with the system font.
  if (!ready) return null;

  return (
    <AccessibilityProvider>
      <ThemeProvider>
      <AuthProvider>
        <ProfileProvider>
          <OffersProvider>
            <ThemedStatusBar />
            <PushNotificationsBridge />
            <Screens />
            <DealMomentHost />
          </OffersProvider>
        </ProfileProvider>
      </AuthProvider>
      </ThemeProvider>
    </AccessibilityProvider>
  );
}

/** Dark status bar text on light screens, light text on dark ones. */
function ThemedStatusBar() {
  const { scheme } = useTheme();
  return <StatusBar style={scheme === "dark" ? "light" : "dark"} />;
}

function Screens() {
  const { reduceMotion } = useAccessibility();
  const { colors, scheme } = useTheme();
  // Navigation's own surfaces (screen backgrounds during transitions, the tab bar) follow the theme too.
  const base = scheme === "dark" ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.link,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
    },
  };
  return (
      <NavigationThemeProvider value={navigationTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: reduceMotion ? "fade" : "default",
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="auth/callback" />
          <Stack.Screen name="item-detail" />
          <Stack.Screen name="add-listing" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="alerts" />
          <Stack.Screen name="saved-items" />
          <Stack.Screen name="collection" />
          <Stack.Screen name="seller" />
          <Stack.Screen name="offers" />
          <Stack.Screen name="offer" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        </Stack>
      </NavigationThemeProvider>
  );
}
