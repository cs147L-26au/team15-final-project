import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

type Client = SupabaseClient<Database>;

/** Short enough to sit in a chip on a phone. The database allows up to 40. */
export const MAX_TAG_LENGTH = 30;

/** Trim and collapse inner spaces, so "  desk   lamp " becomes "desk lamp". */
export function cleanTagName(raw: string) {
  return raw.trim().replace(/\s+/g, " ");
}

/** The existing tag with this name, ignoring case, if there is one. */
export function findTagName(existing: readonly string[], name: string) {
  const wanted = cleanTagName(name).toLowerCase();
  return existing.find((tag) => tag.toLowerCase() === wanted) ?? null;
}

/** Create a tag, or get the existing one with the same name in any case. */
export async function createTag(client: Client, name: string) {
  const { data, error } = await client.rpc("create_tag", { tag_name: cleanTagName(name) });
  if (error) throw error;
  return { id: data.id, name: data.name };
}
