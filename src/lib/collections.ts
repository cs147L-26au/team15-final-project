import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

type Client = SupabaseClient<Database>;

// Saved listings and the user's named collections of them. Every function
// takes the Supabase client so the logic can be unit tested with plain Node.

export const COLLECTION_NAME_MAX_LENGTH = 40;
const MEDIA_BUCKET = "marketplace-media";
const IMAGE_URL_TTL_SECONDS = 60 * 60;

export type SavedListing = {
  id: string;
  name: string;
  priceCents: number;
  status: string;
  imagePath: string | null;
  savedAt: string;
};

export type Collection = {
  id: string;
  name: string;
  createdAt: string;
  /** Listing ids, most recently added first. */
  listingIds: string[];
};

export type CollectionSummary = Collection & {
  itemCount: number;
  coverPath: string | null;
  /** Up to four photo paths, most recently added first, for the collage cover. */
  coverPaths: string[];
};

function toError(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (error instanceof Error) return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return new Error(error.message);
  }
  return new Error(fallback);
}

function isDuplicate(error: unknown) {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "23505");
}

export function validateCollectionName(
  name: string,
  existingNames: readonly string[] = [],
  currentName?: string,
) {
  const trimmed = name.trim();
  if (!trimmed) return "Give your collection a name.";
  if (trimmed.length > COLLECTION_NAME_MAX_LENGTH) {
    return `Collection names must be ${COLLECTION_NAME_MAX_LENGTH} characters or fewer.`;
  }
  const key = trimmed.toLowerCase();
  const taken = existingNames.some(
    (existing) => existing.trim().toLowerCase() === key && existing !== currentName,
  );
  return taken ? `You already have a collection called "${trimmed}".` : null;
}

/** Which collections to add the listing to and remove it from. */
export function diffCollectionIds(current: readonly string[], next: readonly string[]) {
  const before = new Set(current);
  const after = new Set(next);
  return {
    add: [...after].filter((id) => !before.has(id)),
    remove: [...before].filter((id) => !after.has(id)),
  };
}

/**
 * Adds counts and a cover photo to each collection. Listings that are no
 * longer visible (unpublished or deleted) are not counted.
 */
export function summarizeCollections(
  collections: readonly Collection[],
  saved: readonly SavedListing[],
): CollectionSummary[] {
  const byId = new Map(saved.map((listing) => [listing.id, listing]));
  return collections.map((collection) => {
    const visible = collection.listingIds.filter((id) => byId.has(id));
    const paths = visible.map((id) => byId.get(id)?.imagePath).filter((path): path is string => Boolean(path));
    return {
      ...collection,
      listingIds: visible,
      itemCount: visible.length,
      coverPath: paths[0] ?? null,
      coverPaths: paths.slice(0, 4),
    };
  });
}

type SavedRow = {
  created_at: string;
  listing_id: string;
  listings: {
    id: string;
    name: string;
    price_cents: number;
    status: string;
    listing_images: { storage_path: string; position: number }[] | null;
  } | null;
};

export async function fetchSavedListings(client: Client, userId: string): Promise<SavedListing[]> {
  const { data, error } = await client
    .from("saved_items")
    .select("created_at, listing_id, listings(id, name, price_cents, status, listing_images(storage_path, position))")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw toError(error);
  return ((data ?? []) as unknown as SavedRow[])
    .filter((row) => row.listings !== null)
    .map((row) => {
      const listing = row.listings!;
      const first = [...(listing.listing_images ?? [])].sort((a, b) => a.position - b.position)[0];
      return {
        id: listing.id,
        name: listing.name,
        priceCents: listing.price_cents,
        status: listing.status,
        imagePath: first?.storage_path ?? null,
        savedAt: row.created_at,
      };
    });
}

type CollectionRow = {
  id: string;
  name: string;
  created_at: string;
  collection_items: { listing_id: string; created_at: string }[] | null;
};

export async function fetchCollections(client: Client, userId: string): Promise<Collection[]> {
  const { data, error } = await client
    .from("collections")
    .select("id, name, created_at, collection_items(listing_id, created_at)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw toError(error);
  return ((data ?? []) as unknown as CollectionRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    listingIds: [...(row.collection_items ?? [])]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((item) => item.listing_id),
  }));
}

/** Whether the listing is saved, and which collections it is in. */
export async function fetchListingSaveState(client: Client, userId: string, listingId: string) {
  const [savedResult, itemsResult] = await Promise.all([
    client.from("saved_items").select("listing_id").eq("user_id", userId).eq("listing_id", listingId).maybeSingle(),
    client.from("collection_items").select("collection_id").eq("user_id", userId).eq("listing_id", listingId),
  ]);
  if (savedResult.error) throw toError(savedResult.error);
  if (itemsResult.error) throw toError(itemsResult.error);
  return {
    saved: savedResult.data !== null,
    collectionIds: (itemsResult.data ?? []).map((row) => row.collection_id),
  };
}

export async function saveListing(client: Client, userId: string, listingId: string) {
  const { error } = await client.from("saved_items").insert({ user_id: userId, listing_id: listingId });
  // Already saved (e.g. from another screen) is the outcome we wanted.
  if (error && !isDuplicate(error)) throw toError(error);
}

/** Unsaving also removes the listing from every collection (database cascade). */
export async function unsaveListing(client: Client, userId: string, listingId: string) {
  const { error } = await client.from("saved_items").delete().eq("user_id", userId).eq("listing_id", listingId);
  if (error) throw toError(error);
}

export async function createCollection(client: Client, userId: string, name: string) {
  const { data, error } = await client
    .from("collections")
    .insert({ user_id: userId, name: name.trim() })
    .select("id, name, created_at")
    .single();
  if (isDuplicate(error)) throw new Error(`You already have a collection called "${name.trim()}".`);
  if (error || !data) throw toError(error);
  return { id: data.id, name: data.name, createdAt: data.created_at, listingIds: [] } satisfies Collection;
}

export async function renameCollection(client: Client, collectionId: string, name: string) {
  const { error } = await client.from("collections").update({ name: name.trim() }).eq("id", collectionId);
  if (isDuplicate(error)) throw new Error(`You already have a collection called "${name.trim()}".`);
  if (error) throw toError(error);
}

/** Deletes the collection only; its listings stay saved. */
export async function deleteCollection(client: Client, collectionId: string) {
  const { error } = await client.from("collections").delete().eq("id", collectionId);
  if (error) throw toError(error);
}

export async function addToCollection(client: Client, userId: string, collectionId: string, listingId: string) {
  const { error } = await client
    .from("collection_items")
    .insert({ collection_id: collectionId, user_id: userId, listing_id: listingId });
  if (error && !isDuplicate(error)) throw toError(error);
}

export async function removeFromCollection(client: Client, collectionId: string, listingId: string) {
  const { error } = await client
    .from("collection_items")
    .delete()
    .eq("collection_id", collectionId)
    .eq("listing_id", listingId);
  if (error) throw toError(error);
}

/** Signed URLs for listing photos, keyed by storage path. Missing photos are skipped. */
export async function signImagePaths(client: Client, paths: readonly (string | null)[]) {
  const unique = [...new Set(paths.filter((path): path is string => Boolean(path)))];
  const urls = new Map<string, string>();
  if (unique.length === 0) return urls;
  const { data } = await client.storage.from(MEDIA_BUCKET).createSignedUrls(unique, IMAGE_URL_TTL_SECONDS);
  (data ?? []).forEach((entry) => {
    if (entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
  });
  return urls;
}

export function formatListingPrice(cents: number) {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}
