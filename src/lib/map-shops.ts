import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Shop, Tables } from "./database.types";

export type PublishedShop = Shop & { pickup: Tables<"pickup_locations"> | null };
export type LocatedShop = PublishedShop & {
  pickup: Tables<"pickup_locations"> & { latitude: number; longitude: number };
};
export type ShopPin = {
  id: string;
  longitude: number;
  latitude: number;
  label: string;
  shopIds: string[];
};

export function hasMapLocation(shop: PublishedShop): shop is LocatedShop {
  const p = shop.pickup;
  return shop.is_published && Boolean(p?.is_public) &&
    typeof p?.latitude === "number" && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 &&
    typeof p?.longitude === "number" && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180;
}

export function filterMapShops(shops: PublishedShop[], query: string): PublishedShop[] {
  const term = query.trim().toLocaleLowerCase();
  return shops.filter((shop) => shop.is_published && (!term ||
    [shop.name, shop.description, shop.pickup?.label, shop.pickup?.address]
      .some((value) => value?.toLocaleLowerCase().includes(term))));
}

// Group shops at the same pickup spot rather than drawing overlapping pins.
export function groupShopPins(shops: LocatedShop[]): ShopPin[] {
  const pins = new Map<string, ShopPin>();
  for (const shop of shops) {
    const { longitude, latitude, label } = shop.pickup;
    const id = `${longitude.toFixed(6)},${latitude.toFixed(6)}`;
    const existing = pins.get(id);
    if (existing) existing.shopIds.push(shop.id);
    else pins.set(id, { id, longitude, latitude, label, shopIds: [shop.id] });
  }
  return [...pins.values()];
}

export function walkingDirectionsUrl(shop: LocatedShop): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${shop.pickup.latitude},${shop.pickup.longitude}`)}&travelmode=walking`;
}

export async function loadPublishedShops(
  client: SupabaseClient<Database>, signal?: AbortSignal,
): Promise<PublishedShop[]> {
  const shops: PublishedShop[] = [];
  // Avoid silently losing shops to the API's default row limit.
  const pageSize = 200;
  for (let offset = 0; ; offset += pageSize) {
    let query = client.from("shops").select("*, pickup:pickup_locations(*)")
      .eq("is_published", true).order("created_at", { ascending: false })
      .order("id", { ascending: true }).range(offset, offset + pageSize - 1);
    if (signal) query = query.abortSignal(signal);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const page = data ?? [];
    shops.push(...page.filter((shop) => shop.is_published));
    if (page.length < pageSize) return shops;
  }
}
