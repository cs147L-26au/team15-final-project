import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Shop, Tables } from "./database.types";
import type { PickupSelection } from "./maptiler";

type Client = SupabaseClient<Database>;
export type PickupLocation = Tables<"pickup_locations">;

// Mirrors create-shop.ts. Kept local because the Node test runner cannot follow
// extensionless value imports between .ts files; a test guards against drift.
export const SHOP_MEDIA_BUCKET = "marketplace-media";
export const MAX_COVER_BYTES = 6 * 1024 * 1024;

export const SHOP_NAME_MAX_LENGTH = 80;
export const SHOP_DESCRIPTION_MAX_LENGTH = 500;

/** Supabase errors are not always Error instances; keep their message for the UI. */
function toError(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (error instanceof Error) return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return new Error(error.message);
  }
  return new Error(fallback);
}

export function validateShopFields(name: string, description: string) {
  const trimmedName = name.trim();
  if (!trimmedName) return "Shop name is required.";
  if (trimmedName.length > SHOP_NAME_MAX_LENGTH) {
    return `Shop name must be ${SHOP_NAME_MAX_LENGTH} characters or fewer.`;
  }
  if (description.trim().length > SHOP_DESCRIPTION_MAX_LENGTH) {
    return `Description must be ${SHOP_DESCRIPTION_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function pickupToSelection(location: PickupLocation): PickupSelection {
  return {
    id: location.id,
    name: location.label,
    address: location.address,
    latitude: location.latitude ?? 0,
    longitude: location.longitude ?? 0,
    instructions: location.instructions,
  };
}

/**
 * Publishing also makes the shop's pickup spot public: other users cannot read
 * a private pickup location even when the shop itself is visible to them.
 */
export async function setShopPublished(client: Client, shop: Shop, published: boolean): Promise<Shop> {
  if (shop.pickup_location_id) {
    const { error } = await client
      .from("pickup_locations")
      .update({ is_public: published })
      .eq("id", shop.pickup_location_id)
      .eq("user_id", shop.user_id);
    if (error) throw toError(error);
  }

  const { data, error } = await client
    .from("shops")
    .update({ is_published: published })
    .eq("id", shop.id)
    .eq("user_id", shop.user_id)
    .select()
    .single();
  if (error) throw toError(error);
  return data;
}

type ShopChanges = {
  name: string;
  description: string;
  /** The pickup spot to keep, or null to remove it. */
  pickup: PickupSelection | null;
  /** A new cover to upload, "remove" to clear it, or undefined to keep it. */
  cover?: ArrayBuffer | "remove";
};

async function savePickup(client: Client, shop: Shop, pickup: PickupSelection | null) {
  if (!pickup) return null;

  const fields = {
    label: pickup.name.slice(0, 80),
    address: pickup.address.slice(0, 240),
    latitude: pickup.latitude,
    longitude: pickup.longitude,
    instructions: pickup.instructions.slice(0, 500),
    is_public: shop.is_published,
  };

  if (shop.pickup_location_id) {
    const { error } = await client
      .from("pickup_locations")
      .update(fields)
      .eq("id", shop.pickup_location_id)
      .eq("user_id", shop.user_id);
    if (error) throw toError(error);
    return shop.pickup_location_id;
  }

  const { data, error } = await client
    .from("pickup_locations")
    .insert({ ...fields, user_id: shop.user_id })
    .select("id")
    .single();
  if (error) throw toError(error);
  return data.id;
}

export async function updateShop(client: Client, shop: Shop, changes: ShopChanges): Promise<Shop> {
  const validationError = validateShopFields(changes.name, changes.description);
  if (validationError) throw new Error(validationError);
  if (changes.cover instanceof ArrayBuffer &&
      (!changes.cover.byteLength || changes.cover.byteLength > MAX_COVER_BYTES)) {
    throw new Error("Choose a cover photo smaller than 6 MB.");
  }

  let uploadedPath: string | null = null;
  const createdPickup = !shop.pickup_location_id && Boolean(changes.pickup);
  let pickupId: string | null = null;

  try {
    if (changes.cover instanceof ArrayBuffer) {
      // A fresh path per upload avoids stale cached images after replacing a cover.
      uploadedPath = `${shop.user_id}/shops/${shop.id}/cover-${Date.now()}.jpg`;
      const { error } = await client.storage
        .from(SHOP_MEDIA_BUCKET)
        .upload(uploadedPath, changes.cover, { contentType: "image/jpeg", upsert: false });
      if (error) throw new Error(`Could not upload the cover photo: ${error.message}`);
    }

    pickupId = await savePickup(client, shop, changes.pickup);

    const coverPath =
      uploadedPath ?? (changes.cover === "remove" ? null : shop.cover_image_path);
    const { data, error } = await client
      .from("shops")
      .update({
        name: changes.name.trim(),
        description: changes.description.trim(),
        cover_image_path: coverPath,
        pickup_location_id: pickupId,
      })
      .eq("id", shop.id)
      .eq("user_id", shop.user_id)
      .select()
      .single();
    if (error) throw toError(error);

    // Clean up what the shop no longer points to. Leftovers are harmless.
    if (shop.cover_image_path && shop.cover_image_path !== coverPath) {
      await client.storage.from(SHOP_MEDIA_BUCKET).remove([shop.cover_image_path]);
    }
    if (shop.pickup_location_id && !pickupId) {
      await client.from("pickup_locations").delete()
        .eq("id", shop.pickup_location_id).eq("user_id", shop.user_id);
    }
    return data;
  } catch (failure) {
    if (uploadedPath) await client.storage.from(SHOP_MEDIA_BUCKET).remove([uploadedPath]);
    if (createdPickup && pickupId) {
      await client.from("pickup_locations").delete().eq("id", pickupId).eq("user_id", shop.user_id);
    }
    throw toError(failure, "Could not save your changes. Please try again.");
  }
}

export async function deleteShop(client: Client, shop: Shop) {
  const { error } = await client
    .from("shops")
    .delete()
    .eq("id", shop.id)
    .eq("user_id", shop.user_id);
  if (error) throw toError(error);

  // The shop is gone; remove its cover and pickup spot on a best-effort basis.
  if (shop.cover_image_path) {
    await client.storage.from(SHOP_MEDIA_BUCKET).remove([shop.cover_image_path]);
  }
  if (shop.pickup_location_id) {
    await client.from("pickup_locations").delete()
      .eq("id", shop.pickup_location_id).eq("user_id", shop.user_id);
  }
}
