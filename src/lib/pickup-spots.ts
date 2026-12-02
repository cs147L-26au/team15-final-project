import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

// Public pickup spots and the listings available at each, for the Map tab.

type Client = SupabaseClient<Database>;

export type PickupLocationRow = {
  id: string;
  label: string;
  address: string;
  instructions: string;
  latitude: number | null;
  longitude: number | null;
  is_public: boolean;
};

export type SpotListing = {
  id: string;
  name: string;
  priceCents: number;
  status: "available" | "reserved";
  imagePath: string | null;
  /** A ready photo URL that needs no signing (sample listings in fixture builds). */
  imageUrl?: string | null;
  sellerId: string;
};

export type PickupSpot = {
  id: string;
  label: string;
  address: string;
  instructions: string;
  latitude: number;
  longitude: number;
  listings: SpotListing[];
};

export type SpotPin = {
  id: string;
  longitude: number;
  latitude: number;
  label: string;
  /** Spots sharing these coordinates; tapping opens all their listings. */
  spotIds: string[];
  itemCount: number;
};

export type MapListingRow = {
  id: string;
  name: string;
  price_cents: number;
  status: string;
  user_id: string;
  created_at: string;
  listing_images: { storage_path: string; position: number }[] | null;
  pickup: PickupLocationRow | null;
  /** Older listings got their pickup spot from a shop. */
  legacy: { pickup: PickupLocationRow | null } | null;
};

export function hasCoordinates(
  p: PickupLocationRow | null | undefined,
): p is PickupLocationRow & { latitude: number; longitude: number } {
  return Boolean(p?.is_public) &&
    typeof p?.latitude === "number" && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 &&
    typeof p?.longitude === "number" && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180;
}

/** Groups listings that are still for sale under their public, mapped pickup spot. */
export function groupListingsBySpot(rows: readonly MapListingRow[]): PickupSpot[] {
  const spots = new Map<string, PickupSpot>();
  for (const row of rows) {
    if (row.status !== "available" && row.status !== "reserved") continue;
    const place = row.pickup ?? row.legacy?.pickup ?? null;
    if (!hasCoordinates(place)) continue;
    let spot = spots.get(place.id);
    if (!spot) {
      spot = {
        id: place.id,
        label: place.label,
        address: place.address,
        instructions: place.instructions,
        latitude: place.latitude,
        longitude: place.longitude,
        listings: [],
      };
      spots.set(place.id, spot);
    }
    const cover = [...(row.listing_images ?? [])].sort((a, b) => a.position - b.position)[0];
    spot.listings.push({
      id: row.id,
      name: row.name,
      priceCents: row.price_cents,
      status: row.status,
      imagePath: cover?.storage_path ?? null,
      sellerId: row.user_id,
    });
  }
  // Busiest spots first, then alphabetically.
  return [...spots.values()].sort(
    (a, b) => b.listings.length - a.listings.length || a.label.localeCompare(b.label),
  );
}

/** Matches spot names and addresses, and the names of items for sale there. */
export function filterSpots(spots: readonly PickupSpot[], query: string): PickupSpot[] {
  const term = query.trim().toLocaleLowerCase();
  if (!term) return [...spots];
  return spots.filter((spot) =>
    [spot.label, spot.address, ...spot.listings.map((l) => l.name)].some((value) =>
      value.toLocaleLowerCase().includes(term),
    ),
  );
}

/** One pin per location, so spots at the same coordinates don't overlap. */
export function groupSpotPins(spots: readonly PickupSpot[]): SpotPin[] {
  const pins = new Map<string, SpotPin>();
  for (const spot of spots) {
    const id = pinKey(spot);
    const existing = pins.get(id);
    if (existing) {
      existing.spotIds.push(spot.id);
      existing.itemCount += spot.listings.length;
    } else {
      pins.set(id, {
        id,
        longitude: spot.longitude,
        latitude: spot.latitude,
        label: spot.label,
        spotIds: [spot.id],
        itemCount: spot.listings.length,
      });
    }
  }
  return [...pins.values()];
}

function pinKey(spot: PickupSpot): string {
  return `${spot.longitude.toFixed(6)},${spot.latitude.toFixed(6)}`;
}

/** Resolve the whole tapped pin, including co-located sellers' pickup spots. */
export function spotsForPin(spots: readonly PickupSpot[], selectedId: string | null): PickupSpot[] {
  const selected = spots.find((spot) => spot.id === selectedId);
  if (!selected) return [];
  const key = pinKey(selected);
  return spots.filter((spot) => pinKey(spot) === key);
}

export function walkingDirectionsUrl(spot: { latitude: number; longitude: number }): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${spot.latitude},${spot.longitude}`)}&travelmode=walking`;
}

const PICKUP_COLUMNS = "id, label, address, instructions, latitude, longitude, is_public";

export async function loadPickupSpots(client: Client, signal?: AbortSignal): Promise<PickupSpot[]> {
  const rows: MapListingRow[] = [];
  // Avoid silently losing listings to the API's default row limit.
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    let query = client
      .from("listings")
      .select(
        `id, name, price_cents, status, user_id, created_at, listing_images(storage_path, position), pickup:pickup_locations(${PICKUP_COLUMNS}), legacy:shops(pickup:pickup_locations(${PICKUP_COLUMNS}))`,
      )
      .in("status", ["available", "reserved"])
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const page = (data ?? []) as unknown as MapListingRow[];
    rows.push(...page);
    if (page.length < pageSize) return groupListingsBySpot(rows);
  }
}

/** The signed-in seller's own pickup spots, newest first, for the listing form. */
export async function fetchMyPickupSpots(client: Client, userId: string) {
  const { data, error } = await client
    .from("pickup_locations")
    .select(PICKUP_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as PickupLocationRow[];
}

/** Saves a new public pickup spot so buyers can see it on listings and the map. */
export async function createPickupSpot(
  client: Client,
  userId: string,
  place: { name: string; address: string; latitude: number; longitude: number; instructions: string },
) {
  const { data, error } = await client
    .from("pickup_locations")
    .insert({
      user_id: userId,
      label: place.name.slice(0, 80),
      address: place.address.slice(0, 240),
      latitude: place.latitude,
      longitude: place.longitude,
      instructions: place.instructions.slice(0, 500),
      is_public: true,
    })
    .select(PICKUP_COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return data as PickupLocationRow;
}
