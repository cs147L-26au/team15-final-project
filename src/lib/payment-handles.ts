import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";
import { HANDLE_METHODS, type HandleMethod, isHandleMethod, normalizeHandle } from "./payment-methods";

type Client = SupabaseClient<Database>;
export type PaymentHandles = Partial<Record<HandleMethod, string>>;

/** Your saved payment handles. Only you (and buyers whose offer you accepted) can read them. */
export async function loadMyHandles(client: Client, userId: string): Promise<PaymentHandles> {
  const { data, error } = await client.from("payment_handles").select("method, handle").eq("user_id", userId);
  if (error) throw new Error(error.message);
  const handles: PaymentHandles = {};
  (data ?? []).forEach((row) => {
    if (isHandleMethod(row.method)) handles[row.method] = row.handle;
  });
  return handles;
}

/** Save the handles for the methods you take, and remove the rest. */
export async function saveMyHandles(client: Client, userId: string, handles: PaymentHandles) {
  const keep = HANDLE_METHODS.flatMap((method) => {
    const handle = handles[method] ? normalizeHandle(method, handles[method]!) : "";
    return handle ? [{ user_id: userId, method, handle, updated_at: new Date().toISOString() }] : [];
  });
  const drop = HANDLE_METHODS.filter((method) => !keep.some((row) => row.method === method));
  if (keep.length > 0) {
    const { error } = await client.from("payment_handles").upsert(keep, { onConflict: "user_id,method" });
    if (error) throw new Error(error.message);
  }
  if (drop.length > 0) {
    const { error } = await client.from("payment_handles").delete().eq("user_id", userId).in("method", drop);
    if (error) throw new Error(error.message);
  }
}
