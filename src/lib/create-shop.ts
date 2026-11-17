import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Shop } from "./database.types";
import type { PickupSelection } from "./maptiler";

export const SHOP_MEDIA_BUCKET = "marketplace-media";
export const MAX_COVER_BYTES = 6 * 1024 * 1024;

type ShopInput = {
  userId: string;
  name: string;
  description: string;
  pickup: PickupSelection | null;
  cover?: ArrayBuffer;
};

export async function createShopWithPickup(
  client: SupabaseClient<Database>,
  { userId, name, description, pickup, cover }: ShopInput,
): Promise<Shop> {
  if (cover && (!cover.byteLength || cover.byteLength > MAX_COVER_BYTES)) {
    throw new Error("Choose a cover photo smaller than 6 MB.");
  }
  let pickupId: string | null = null;
  let shopId: string | null = null;
  let coverPath: string | null = null;
  try {
    if (pickup) {
      const { data: location, error } = await client.from("pickup_locations")
        .insert({
          user_id: userId,
          label: pickup.name.slice(0, 80),
          address: pickup.address.slice(0, 240),
          latitude: pickup.latitude,
          longitude: pickup.longitude,
          instructions: pickup.instructions,
          // New shops and their pickup spots remain private drafts.
          is_public: false,
        }).select("id").single();
      if (error) throw error;
      pickupId = location.id;
    }

    const { data, error } = await client.from("shops")
      .insert({
        name,
        description,
        user_id: userId,
        ...(pickupId ? { pickup_location_id: pickupId } : {}),
      }).select().single();
    if (error) throw error;
    shopId = data.id;
    if (cover) {
      // Storage RLS requires the seller's shop to exist before its photo upload.
      coverPath = `${userId}/shops/${data.id}/cover.jpg`;
      const { error: uploadError } = await client.storage.from(SHOP_MEDIA_BUCKET)
        .upload(coverPath, cover, { contentType: "image/jpeg", upsert: false });
      if (uploadError) throw new Error(`Could not upload the cover photo: ${uploadError.message}`);
      const { data: updated, error: updateError } = await client.from("shops")
        .update({ cover_image_path: coverPath }).eq("id", data.id).eq("user_id", userId)
        .select().single();
      if (updateError) throw updateError;
      return updated;
    }
    return data;
  } catch (failure) {
    let cleanupFailed = false;
    if (coverPath) {
      try {
        const { error } = await client.storage.from(SHOP_MEDIA_BUCKET).remove([coverPath]);
        cleanupFailed = Boolean(error);
      } catch { cleanupFailed = true; }
    }
    if (shopId) {
      try {
        const { error } = await client.from("shops").delete().eq("id", shopId).eq("user_id", userId);
        cleanupFailed = Boolean(error) || cleanupFailed;
      } catch { cleanupFailed = true; }
    }
    if (pickupId) {
      // A failed shop save should not leave its newly inserted location behind.
      try {
        const { error } = await client.from("pickup_locations")
          .delete().eq("id", pickupId).eq("user_id", userId);
        cleanupFailed = Boolean(error) || cleanupFailed;
      } catch {
        cleanupFailed = true;
      }
    }
    const message = failure && typeof failure === "object" && "message" in failure
      ? String(failure.message) : "Could not save your shop. Please try again.";
    throw new Error(cleanupFailed ? `${message} Some temporary data could not be removed. Check My shops before retrying.` : message);
  }
}
