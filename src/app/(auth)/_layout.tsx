import { Redirect, Stack } from "expo-router";

import { FullScreenLoader } from "../../components/ui";
import { useAuth } from "../../providers/AuthProvider";

export default function AuthLayout() {
  const { isGuest, isLoading, session } = useAuth();

  if (isLoading) {
    return <FullScreenLoader label="Checking your session…" />;
  }
  if (session || isGuest) {
    return <Redirect href="/(tabs)" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
