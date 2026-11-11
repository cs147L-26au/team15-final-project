import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="item-detail" />
      <Stack.Screen name="shop" />
      <Stack.Screen name="create-shop" />
      <Stack.Screen name="add-listing" />
      <Stack.Screen name="pickup-location" />
    </Stack>
  );
}
