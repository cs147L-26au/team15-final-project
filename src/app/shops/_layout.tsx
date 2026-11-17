import { Redirect, Stack } from "expo-router";

import { FullScreenLoader } from "../../components/ui";
import { useAuth } from "../../providers/AuthProvider";

export default function ShopsLayout() {
  const { isGuest, isLoading, session } = useAuth();

  if (isLoading) {
    return <FullScreenLoader label="Loading your shops…" />;
  }
  if (!session) {
    return <Redirect href={isGuest ? "/(tabs)/profile" : "/sign-in"} />;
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
      <Stack.Screen name="[id]" options={{ title: "Shop details" }} />
    </Stack>
  );
}
