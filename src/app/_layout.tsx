import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AccessibilityProvider, useAccessibility } from "../providers/AccessibilityProvider";
import PushNotificationsBridge from "../components/PushNotificationsBridge";
import { AuthProvider } from "../providers/AuthProvider";
import { OffersProvider } from "../providers/OffersProvider";
import { ProfileProvider } from "../providers/ProfileProvider";

export default function RootLayout() {
  return (
    <AccessibilityProvider>
      <AuthProvider>
        <ProfileProvider>
          <OffersProvider>
            <StatusBar style="dark" />
            <PushNotificationsBridge />
            <Screens />
          </OffersProvider>
        </ProfileProvider>
      </AuthProvider>
    </AccessibilityProvider>
  );
}

function Screens() {
  const { reduceMotion } = useAccessibility();
  return (
        <Stack screenOptions={{ headerShown: false, animation: reduceMotion ? "fade" : "default" }}>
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
  );
}
