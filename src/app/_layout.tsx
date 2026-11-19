import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AuthProvider } from "../providers/AuthProvider";
import { ProfileProvider } from "../providers/ProfileProvider";

export default function RootLayout() {
  return (
    <AuthProvider>
      <ProfileProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="auth/callback" />
          <Stack.Screen name="shops" />
          <Stack.Screen name="item-detail" />
          <Stack.Screen name="shop" />
          <Stack.Screen name="create-shop" />
          <Stack.Screen name="edit-shop" />
          <Stack.Screen name="add-listing" />
          <Stack.Screen name="pickup-location" />
          <Stack.Screen name="edit-profile" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="saved-items" />
          <Stack.Screen name="collection" />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        </Stack>
      </ProfileProvider>
    </AuthProvider>
  );
}
