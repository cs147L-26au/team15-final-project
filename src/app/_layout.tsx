import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AccessibilityProvider, useAccessibility } from "../providers/AccessibilityProvider";
import PushNotificationsBridge from "../components/PushNotificationsBridge";
import { AuthProvider } from "../providers/AuthProvider";
import { OffersProvider } from "../providers/OffersProvider";
import { ProfileProvider } from "../providers/ProfileProvider";
import { ThemeProvider, useTheme } from "../providers/ThemeProvider";

export default function RootLayout() {
  return (
    <AccessibilityProvider>
      <ThemeProvider>
      <AuthProvider>
        <ProfileProvider>
          <OffersProvider>
            <ThemedStatusBar />
            <PushNotificationsBridge />
            <Screens />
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
