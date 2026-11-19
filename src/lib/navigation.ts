import { type Href, router } from "expo-router";

/**
 * Back button behavior that never leaves the user stuck. A screen can be
 * opened with nothing underneath it (after an app reload or from a link), and
 * `router.back()` then does nothing. In that case go to `fallback` instead.
 */
export function goBack(fallback: Href = "/(tabs)") {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
