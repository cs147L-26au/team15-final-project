import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { AuthProvider } from "../providers/AuthProvider";

export default function RootLayout() {
  return (
    <AuthProvider>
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
        <Stack.Screen name="add-listing" />
        <Stack.Screen name="pickup-location" />
      </Stack>
    </AuthProvider>
  );
}
