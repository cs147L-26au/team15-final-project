import { Redirect } from "expo-router";

import { FullScreenLoader } from "../components/ui";
import { useAuth } from "../providers/AuthProvider";

export default function HomeScreen() {
  const { isGuest, isLoading, session } = useAuth();

  if (isLoading) {
    return <FullScreenLoader label="Loading Selli…" />;
  }

  return <Redirect href={session || isGuest ? "/(tabs)" : "/sign-in"} />;
}
