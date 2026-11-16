import { Redirect, Stack } from "expo-router";

import { FullScreenLoader } from "../../components/ui";
import { useAuth } from "../../providers/AuthProvider";

export default function ShopsLayout() {
  const { isLoading, session } = useAuth();

  if (isLoading) {
    return <FullScreenLoader label="Loading your shops…" />;
  }
  if (!session) {
    return <Redirect href="/sign-in" />;
  }

  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: "#faf9fc" },
        headerBackTitle: "Back",
        headerShadowVisible: false,
        headerStyle: { backgroundColor: "#faf9fc" },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="new" options={{ title: "Create shop" }} />
      <Stack.Screen name="[id]" options={{ title: "Shop details" }} />
    </Stack>
  );
}
