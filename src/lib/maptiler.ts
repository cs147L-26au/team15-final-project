export type PickupPlace = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
};

export type PickupSelection = PickupPlace & { instructions: string };

export const MAPTILER_USER_AGENT = "Selli/1.0";

export function parsePlaces(payload: unknown): PickupPlace[] {
  if (!payload || typeof payload !== "object" ||
      !("features" in payload) || !Array.isArray(payload.features)) {
    throw new Error("Location search returned an unexpected response. Try again.");
  }

  return payload.features.flatMap((feature: unknown) => {
    if (!feature || typeof feature !== "object") return [];
    const f = feature as Record<string, unknown>;
    const coordinates = f.center;
    if (!Array.isArray(coordinates) || coordinates.length < 2 ||
        typeof coordinates[0] !== "number" || typeof coordinates[1] !== "number" ||
        !Number.isFinite(coordinates[0]) || !Number.isFinite(coordinates[1]) ||
        Math.abs(coordinates[0]) > 180 || Math.abs(coordinates[1]) > 90 ||
        typeof f.place_name !== "string" || !f.place_name.trim() ||
        (typeof f.id !== "string" && typeof f.id !== "number")) return [];

    return [{
      id: String(f.id),
      name: typeof f.text === "string" && f.text.trim() ? f.text : f.place_name,
      address: f.place_name,
      longitude: coordinates[0],
      latitude: coordinates[1],
    }];
  });
}

export async function searchPickupLocations(
  query: string,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<PickupPlace[]> {
  const term = query.trim();
  if (term.length < 2) throw new Error("Enter at least two characters to search.");
  const key = process.env.EXPO_PUBLIC_MAPTILER_API_KEY?.trim();
  if (!key) throw new Error("Location search is not configured. Add EXPO_PUBLIC_MAPTILER_API_KEY to .env and restart Expo.");

  const params = new URLSearchParams({
    key,
    types: "address,poi",
    country: "us",
    language: "en",
    limit: "5",
    autocomplete: "false",
    // Prefer Stanford without requesting the device's location.
    proximity: "-122.1697,37.4275",
  });

  let response: Response;
  try {
    response = await fetcher(
      `https://api.maptiler.com/geocoding/${encodeURIComponent(term)}.json?${params}`,
      { headers: { "User-Agent": MAPTILER_USER_AGENT }, signal },
    );
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error("Could not reach location search. Check your connection and try again.");
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error("MapTiler rejected the key. Check the API key and allow the User-Agent Selli/1.0; leave HTTP Origins blank for the mobile app.");
  }
  if (response.status === 429) {
    throw new Error("Location search has reached its usage limit. Please try again later.");
  }
  if (!response.ok) throw new Error("Location search is temporarily unavailable. Try again.");
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Location search returned an unreadable response. Try again.");
  }
  return parsePlaces(payload);
}
