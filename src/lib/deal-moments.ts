// When a deal is made or finished, both people see a full-screen moment once
// (components/DealMoment.tsx). These helpers decide which offers deserve one.
// Kept free of app imports for Node tests.

import type { Role } from "./offers";

function roleIn(offer: { buyer_id: string; seller_id: string }, me: string | null | undefined): Role | null {
  if (!me) return null;
  if (offer.buyer_id === me) return "buyer";
  if (offer.seller_id === me) return "seller";
  return null;
}

export type DealMomentKind = "accepted" | "completed";
export type DealMoment = { offerId: string; kind: DealMomentKind; role: Role; key: string };

type OfferLike = {
  id: string;
  status: string;
  buyer_id: string;
  seller_id: string;
  accepted_at: string | null;
  completed_at: string | null;
};

/** Only recent deals get a moment, so older ones don't appear the first time someone updates the app. */
export const MOMENT_WINDOW_HOURS = 72;

export const momentKey = (offerId: string, kind: DealMomentKind) => `${offerId}:${kind}`;

/** The moment this offer calls for right now, if any: finished beats accepted. */
export function momentFor(offer: OfferLike, me: string | null | undefined, now = Date.now()): DealMoment | null {
  const role = roleIn(offer, me);
  if (!role) return null;
  const recent = (iso: string | null) => Boolean(iso) && now - Date.parse(iso!) <= MOMENT_WINDOW_HOURS * 3_600_000;
  let kind: DealMomentKind | null = null;
  if (offer.status === "completed" && recent(offer.completed_at)) kind = "completed";
  else if (offer.status === "accepted" && recent(offer.accepted_at)) kind = "accepted";
  if (!kind) return null;
  return { offerId: offer.id, kind, role, key: momentKey(offer.id, kind) };
}

/**
 * Moments not yet seen, oldest first. Seeing a deal's "completed" moment also
 * counts as seeing its "accepted" one, so a finished deal never shows both.
 */
export function pendingMoments(offers: readonly OfferLike[], me: string | null | undefined, seen: ReadonlySet<string>, now = Date.now()) {
  return offers
    .map((o) => momentFor(o, me, now))
    .filter((m): m is DealMoment => m !== null && !seen.has(m.key))
    .reverse();
}

/** Keys to remember once a moment has been shown. */
export function keysToMarkSeen(moment: DealMoment) {
  return moment.kind === "completed"
    ? [moment.key, momentKey(moment.offerId, "accepted")]
    : [moment.key];
}
