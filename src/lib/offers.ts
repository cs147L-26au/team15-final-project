import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "./database.types";

type Client = SupabaseClient<Database>;

// Offers between a buyer and a seller. Every change goes through a database
// function (supabase/migrations/20261201140000_create_offers.sql), which
// checks whose turn it is; these helpers only call those functions and
// describe offers for the screens. Kept free of app imports for Node tests.

export type OfferStatus =
  | "pending" // waiting on the seller
  | "countered" // waiting on the buyer
  | "accepted"
  | "declined"
  | "withdrawn"
  | "expired"
  | "cancelled"
  | "completed";

export type Offer = Database["public"]["Tables"]["offers"]["Row"] & { status: OfferStatus };
export type OfferEvent = Database["public"]["Tables"]["offer_events"]["Row"];
export type Role = "buyer" | "seller";
export type BuyerStep = "paid" | "received";
export type SellerStep = "delivered" | "payment_received";
export type OfferStep = BuyerStep | SellerStep;

export const OFFER_HOURS = 48;
export const EXTENSION_HOURS = 24;
export const MAX_OFFER_MESSAGE = 500;

export const STEP_LABELS: Record<OfferStep, string> = {
  paid: "Payment sent",
  received: "Item received",
  delivered: "Item delivered",
  payment_received: "Payment received",
};
export const BUYER_STEPS: BuyerStep[] = ["paid", "received"];
export const SELLER_STEPS: SellerStep[] = ["delivered", "payment_received"];

const STEP_COLUMN: Record<OfferStep, keyof Offer> = {
  paid: "buyer_paid_at",
  received: "buyer_received_at",
  delivered: "seller_delivered_at",
  payment_received: "seller_payment_received_at",
};

type OfferLike = Pick<
  Offer,
  | "status"
  | "expires_at"
  | "buyer_id"
  | "seller_id"
  | "buyer_paid_at"
  | "buyer_received_at"
  | "seller_delivered_at"
  | "seller_payment_received_at"
>;

export function roleIn(offer: Pick<Offer, "buyer_id" | "seller_id">, me: string | null | undefined): Role | null {
  if (!me) return null;
  if (offer.buyer_id === me) return "buyer";
  if (offer.seller_id === me) return "seller";
  return null;
}

/** The status as of now: an open offer past its deadline is expired even before the database marks it. */
export function currentStatus(offer: Pick<Offer, "status" | "expires_at">, now = Date.now()): OfferStatus {
  if ((offer.status === "pending" || offer.status === "countered") && Date.parse(offer.expires_at) <= now) {
    return "expired";
  }
  return offer.status;
}

export function isOpen(offer: Pick<Offer, "status" | "expires_at">, now = Date.now()) {
  const status = currentStatus(offer, now);
  return status === "pending" || status === "countered";
}

/** Who has to answer next on an open offer. */
export function whoseTurn(offer: Pick<Offer, "status" | "expires_at">, now = Date.now()): Role | null {
  const status = currentStatus(offer, now);
  if (status === "pending") return "seller";
  if (status === "countered") return "buyer";
  return null;
}

export function isStepDone(offer: Partial<Offer>, step: OfferStep) {
  return Boolean(offer[STEP_COLUMN[step]]);
}

/** True when this person has something to do: answer an offer, or check off a step of an accepted deal. */
export function needsAction(offer: OfferLike, me: string | null | undefined, now = Date.now()) {
  const role = roleIn(offer, me);
  if (!role) return false;
  if (whoseTurn(offer, now) === role) return true;
  if (offer.status !== "accepted") return false;
  const steps: OfferStep[] = role === "buyer" ? BUYER_STEPS : SELLER_STEPS;
  return steps.some((step) => !isStepDone(offer as Partial<Offer>, step));
}

/** "2 days left", "5 hours left", "12 minutes left", or "Expired". */
export function timeLeftLabel(expiresAt: string, now = Date.now()) {
  const ms = Date.parse(expiresAt) - now;
  if (ms <= 0) return "Expired";
  const minutes = Math.ceil(ms / 60_000);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} left`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} left`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest > 0 ? `${days}d ${rest}h left` : `${days} ${days === 1 ? "day" : "days"} left`;
}

/** A short status line from this person's side of the offer. */
export function statusLabel(offer: OfferLike, me: string | null | undefined, now = Date.now()) {
  const role = roleIn(offer, me);
  const status = currentStatus(offer, now);
  switch (status) {
    case "pending":
      return role === "seller" ? "New offer: your turn" : "Waiting for the seller";
    case "countered":
      return role === "buyer" ? "Counteroffer: your turn" : "Waiting for the buyer";
    case "accepted":
      return needsAction(offer, me, now) ? "Accepted: finish up" : "Accepted: waiting on the other side";
    case "completed":
      return role === "buyer" ? "Bought" : "Sold";
    case "declined":
      return "Declined";
    case "withdrawn":
      return "Withdrawn";
    case "expired":
      return "Expired";
    case "cancelled":
      return "Called off";
  }
}

export function formatCents(cents: number) {
  if (cents === 0) return "Free";
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

/** One line of history: "You offered $15", "Sam countered at $18", ... */
export function describeEvent(event: Pick<OfferEvent, "kind" | "actor_id" | "amount_cents">, me: string | null | undefined, names: Record<string, string>) {
  const who = !event.actor_id ? "Selli" : event.actor_id === me ? "You" : names[event.actor_id]?.split(" ")[0] ?? "They";
  const price = event.amount_cents != null ? formatCents(event.amount_cents) : "";
  switch (event.kind) {
    case "offered":
      return `${who} offered ${price}`;
    case "countered":
      return `${who} countered at ${price}`;
    case "accepted":
      return `${who} accepted ${price}`;
    case "declined":
      return `${who} declined`;
    case "withdrawn":
      return `${who} withdrew the offer`;
    case "extended":
      return `${who} gave it ${EXTENSION_HOURS} more hours`;
    case "expired":
      return "The offer expired";
    case "cancelled":
      return `${who} called off the deal`;
    case "completed":
      return "Sale complete";
    default:
      return `${who} checked off ${STEP_LABELS[event.kind as OfferStep]?.toLowerCase() ?? event.kind}`;
  }
}

// --- Database calls -------------------------------------------------------

function unwrap<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  if (data == null) throw new Error("Something went wrong. Try again.");
  return data;
}

export async function makeOffer(client: Client, listingId: string, cents: number, note: string) {
  return unwrap(await client.rpc("make_offer", { target_listing: listingId, price_cents: cents, note: note.trim() })) as Offer;
}
export async function counterOffer(client: Client, offerId: string, cents: number, note: string) {
  return unwrap(await client.rpc("counter_offer", { target: offerId, price_cents: cents, note: note.trim() })) as Offer;
}
export async function acceptOffer(client: Client, offerId: string) {
  return unwrap(await client.rpc("accept_offer", { target: offerId })) as Offer;
}
export async function declineOffer(client: Client, offerId: string, note = "") {
  return unwrap(await client.rpc("decline_offer", { target: offerId, note: note.trim() })) as Offer;
}
export async function withdrawOffer(client: Client, offerId: string) {
  return unwrap(await client.rpc("withdraw_offer", { target: offerId })) as Offer;
}
export async function extendOffer(client: Client, offerId: string) {
  return unwrap(await client.rpc("extend_offer", { target: offerId })) as Offer;
}
export async function cancelOffer(client: Client, offerId: string, note = "") {
  return unwrap(await client.rpc("cancel_offer", { target: offerId, note: note.trim() })) as Offer;
}
export async function markStep(client: Client, offerId: string, step: OfferStep) {
  return unwrap(await client.rpc("mark_offer_step", { target: offerId, step })) as Offer;
}

/** Offers and saves on a listing, for its page. Zeros if the counts can't load. */
export async function fetchListingActivity(client: Client, listingId: string) {
  const { data, error } = await client.rpc("listing_activity", { target_listing: listingId });
  if (error || !data?.[0]) return { offers: 0, saves: 0 };
  return { offers: data[0].offer_count, saves: data[0].save_count };
}

export type OfferSummary = Offer & {
  listing: {
    id: string;
    name: string;
    status: string;
    price_cents: number;
    /** First photo's storage path, when the listing has photos. */
    listing_images?: { storage_path: string; position: number }[] | null;
    /** Signed URL of the first photo, filled in by OffersProvider. */
    imageUrl?: string | null;
  } | null;
};

/** The storage path of an offer's listing photo, if it has one. */
export function offerImagePath(offer: Pick<OfferSummary, "listing">): string | null {
  const images = [...(offer.listing?.listing_images ?? [])].sort((a, b) => a.position - b.position);
  return images[0]?.storage_path ?? null;
}

/** Every offer you're part of, newest activity first. Expires stale ones first. */
export async function fetchMyOffers(client: Client): Promise<OfferSummary[]> {
  await client.rpc("refresh_my_offers");
  const { data, error } = await client
    .from("offers")
    .select("*, listing:listings(id, name, status, price_cents, listing_images(storage_path, position))")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as OfferSummary[];
}

/** Your live offer on a listing, if you have one (so the page can say "View your offer"). */
export function openOfferOn(offers: readonly OfferSummary[], listingId: string, me: string | null | undefined, now = Date.now()) {
  return (
    offers.find(
      (o) => o.listing_id === listingId && o.buyer_id === me && (isOpen(o, now) || o.status === "accepted"),
    ) ?? null
  );
}
