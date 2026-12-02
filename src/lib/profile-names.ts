import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

/** Display names for a set of user ids, in one request. Missing people are left out. */
export async function fetchDisplayNames(client: SupabaseClient<Database>, ids: readonly string[]) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return {} as Record<string, string>;
  const { data } = await client.from("profiles").select("id, display_name").in("id", unique);
  return Object.fromEntries((data ?? []).map((p) => [p.id, p.display_name])) as Record<string, string>;
}
