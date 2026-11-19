import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

type Client = SupabaseClient<Database>;

// Editing, status changes, and deletion for a seller's own listings. Every
// function takes the Supabase client so it can be unit tested with plain Node.

export const LISTING_MEDIA_BUCKET = "marketplace-media";
export const MAX_LISTING_PHOTOS = 10;
export type ListingStatusValue = "available" | "reserved" | "sold";

function toError(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (error instanceof Error) return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return new Error(error.message);
  }
  return new Error(fallback);
}

/** Price text to cents, or null if invalid. Blank means free. */
export function parsePriceCents(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, "");
  if (cleaned === "") return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const cents = Math.round(parseFloat(cleaned) * 100);
  return cents <= 100000000 ? cents : null;
}

/** Cents back to editable price text: free is blank, whole dollars drop ".00". */
export function formatPriceInput(cents: number) {
  if (cents === 0) return "";
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

export type ValidatedListingFields =
  | { error: string }
  | { value: { name: string; description: string; priceCents: number } };

export function validateListingFields(fields: {
  name: string;
  price: string;
  description: string;
}): ValidatedListingFields {
  const name = fields.name.trim();
  const description = fields.description.trim();
  const priceCents = parsePriceCents(fields.price);
  if (!name) return { error: "Item name is required." };
  if (name.length > 100) return { error: "Item name must be 100 characters or fewer." };
  if (priceCents === null) return { error: "Enter a valid price like 12 or 12.50, or leave it blank if free." };
  if (description.length > 2000) return { error: "Description must be 2000 characters or fewer." };
  return { value: { name, description, priceCents } };
}

export async function setListingStatus(client: Client, listingId: string, status: ListingStatusValue) {
  const { error } = await client.from("listings").update({ status }).eq("id", listingId);
  if (error) throw toError(error);
}

/** Adds and removes tag links so the listing ends up with exactly `nextTagIds`. */
export async function replaceListingTags(
  client: Client,
  listingId: string,
  currentTagIds: readonly string[],
  nextTagIds: readonly string[],
) {
  const remove = currentTagIds.filter((id) => !nextTagIds.includes(id));
  const add = nextTagIds.filter((id) => !currentTagIds.includes(id));
  if (remove.length > 0) {
    const { error } = await client.from("listing_tags").delete().eq("listing_id", listingId).in("tag_id", remove);
    if (error) throw toError(error);
  }
  if (add.length > 0) {
    const { error } = await client
      .from("listing_tags")
      .insert(add.map((tag_id) => ({ listing_id: listingId, tag_id })));
    if (error) throw toError(error);
  }
}

/**
 * Makes the listing's photos exactly `orderedPaths`, in order. Positions are
 * unique per listing, so the rows are replaced rather than shuffled; if the
 * insert fails, the previous rows are restored.
 */
export async function replaceListingImages(
  client: Client,
  listingId: string,
  previousPaths: readonly string[],
  orderedPaths: readonly string[],
) {
  const rows = (paths: readonly string[]) =>
    paths.map((storage_path, position) => ({ listing_id: listingId, storage_path, position }));

  const { error: deleteError } = await client.from("listing_images").delete().eq("listing_id", listingId);
  if (deleteError) throw toError(deleteError);
  if (orderedPaths.length === 0) return;

  const { error: insertError } = await client.from("listing_images").insert(rows(orderedPaths));
  if (insertError) {
    if (previousPaths.length > 0) await client.from("listing_images").insert(rows(previousPaths));
    throw toError(insertError);
  }
}

/** Best effort: a leftover file is harmless, so failures are not surfaced. */
export async function removeListingFiles(client: Client, paths: readonly string[]) {
  if (paths.length === 0) return;
  await client.storage.from(LISTING_MEDIA_BUCKET).remove([...paths]);
}

/**
 * Deletes the listing. Its photos rows, tags, saves, and collection entries go
 * with it (database cascades); the photo files are then removed from storage.
 */
export async function deleteListing(client: Client, listingId: string, photoPaths: readonly string[]) {
  const { error } = await client.from("listings").delete().eq("id", listingId);
  if (error) throw toError(error);
  await removeListingFiles(client, photoPaths);
}

// ---- Listing form logic (kept here so it can be tested without React) ----

export type ListingStatusLabel = "Available" | "Reserved" | "Sold";

export function statusToLabel(status: string): ListingStatusLabel {
  if (status === "reserved") return "Reserved";
  if (status === "sold") return "Sold";
  return "Available";
}

export function labelToStatus(label: string): ListingStatusValue {
  const value = label.toLowerCase();
  return value === "reserved" || value === "sold" ? value : "available";
}

/**
 * Tag IDs for the selected tag names. `complete` is false when some selected
 * names have no loaded tag, in which case saving would silently drop tags.
 */
export function resolveTagIds(selectedNames: readonly string[], tags: readonly { id: string; name: string }[]) {
  const tagIds = tags.filter((t) => selectedNames.includes(t.name)).map((t) => t.id);
  return { tagIds, complete: tagIds.length >= new Set(selectedNames).size };
}

export function photoOrderChanged(previous: readonly string[], next: readonly string[]) {
  return previous.length !== next.length || next.some((path, i) => path !== previous[i]);
}

export type ListingFormValues = {
  name: string;
  price: string;
  description: string;
  selectedTags: string[];
  condition: string;
  availability: string;
  /** Selected pickup spot id (or a marker for a new one); null means decide with the buyer. */
  pickupKey: string | null;
  photos: { uri: string; path?: string }[];
};

/** Comparable fingerprint of the form: tag order doesn't matter, photo order does. */
export function listingFormSnapshot(v: ListingFormValues) {
  return JSON.stringify({
    name: v.name,
    price: v.price,
    description: v.description,
    selectedTags: [...v.selectedTags].sort(),
    condition: v.condition,
    availability: v.availability,
    pickupKey: v.pickupKey,
    photos: v.photos.map((p) => p.path ?? p.uri),
  });
}
