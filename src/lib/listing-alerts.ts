import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

type Client = SupabaseClient<Database>;

// Item alerts: a push notification when someone lists something whose name
// matches a saved keyword. The database does the matching and sending (see
// supabase/migrations/*_create_listing_alerts.sql); these helpers mirror its
// rules so the app can validate and preview before saving.

export const MAX_ALERTS = 20;
export const MIN_KEYWORD_LENGTH = 2;
export const MAX_KEYWORD_LENGTH = 40;

export type ListingAlert = { id: string; keyword: string; createdAt: string };

/** Lowercase, with every run of punctuation or spaces turned into one space. */
export function normalizeKeyword(raw: string) {
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Why a keyword can't be saved, or null if it can. */
export function keywordProblem(raw: string, existing: readonly string[] = []) {
  const keyword = normalizeKeyword(raw);
  if (keyword.length < MIN_KEYWORD_LENGTH) return "Type at least 2 letters, like “chair” or “monitor”.";
  if (keyword.length > MAX_KEYWORD_LENGTH) return `Keep it under ${MAX_KEYWORD_LENGTH} characters.`;
  if (existing.includes(keyword)) return `You already have an alert for “${keyword}”.`;
  if (existing.length >= MAX_ALERTS) return `You can have up to ${MAX_ALERTS} alerts. Remove one to add another.`;
  return null;
}

/**
 * Same rule as the database: the keyword must start a word in the listing's
 * name. "chair" matches "Desk chair" and "Chairs (2)" but not "Armchair".
 */
export function alertMatches(listingName: string, keyword: string) {
  const wanted = normalizeKeyword(keyword);
  if (!wanted) return false;
  return ` ${normalizeKeyword(listingName)} `.includes(` ${wanted}`);
}

export async function fetchAlerts(client: Client): Promise<ListingAlert[]> {
  const { data, error } = await client
    .from("listing_alerts")
    .select("id, keyword, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({ id: row.id, keyword: row.keyword, createdAt: row.created_at }));
}

export async function addAlert(client: Client, raw: string): Promise<ListingAlert> {
  const { data, error } = await client
    .from("listing_alerts")
    .insert({ keyword: normalizeKeyword(raw) })
    .select("id, keyword, created_at")
    .single();
  if (error) {
    if (error.code === "23505") throw new Error(`You already have an alert for “${normalizeKeyword(raw)}”.`);
    if (error.code === "P0001") throw new Error(error.message);
    throw error;
  }
  return { id: data.id, keyword: data.keyword, createdAt: data.created_at };
}

export async function removeAlert(client: Client, id: string) {
  const { error } = await client.from("listing_alerts").delete().eq("id", id);
  if (error) throw error;
}

/** "$25", "$12.50", or "Free", the same as the database's push messages. */
export function formatAlertPrice(priceCents: number) {
  if (priceCents === 0) return "Free";
  return priceCents % 100 === 0 ? `$${priceCents / 100}` : `$${(priceCents / 100).toFixed(2)}`;
}

/** The longest (most specific) keyword that matches, like the database picks. */
export function bestMatchingKeyword(listingName: string, keywords: readonly string[]) {
  return keywords
    .filter((keyword) => alertMatches(listingName, keyword))
    .sort((a, b) => b.length - a.length)[0] ?? null;
}

/** Title, body, and tap data for an alert, matching the database's push. */
export function alertNotificationContent(
  listing: { id: string; name: string; priceCents: number },
  keyword: string,
) {
  return {
    title: `New listing: ${listing.name}`,
    body: `${formatAlertPrice(listing.priceCents)} · Matches your “${keyword}” alert`,
    data: { type: "listing_alert", listingId: listing.id },
  };
}
