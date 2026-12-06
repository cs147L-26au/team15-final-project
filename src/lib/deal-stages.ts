// The four stages of an accepted deal, and who each one is waiting on. A stage is
// done only when both people have checked off their side of it; when one has and
// the other hasn't, it is pending on the other person. Kept free of app imports
// for Node tests.

import type { Role } from "./offers";

type DealLike = {
  status: string;
  buyer_paid_at: string | null;
  buyer_received_at: string | null;
  seller_delivered_at: string | null;
  seller_payment_received_at: string | null;
};

export type StageState = "done" | "pending" | "todo";
export type Stage = { key: "accepted" | "paid" | "handoff" | "done"; label: string; state: StageState; waitingOn: Role | null };

/** One two-sided stage: done when both checked, pending on whoever hasn't when one has. */
function pair(complete: boolean, buyerDone: boolean, sellerDone: boolean): { state: StageState; waitingOn: Role | null } {
  if (complete || (buyerDone && sellerDone)) return { state: "done", waitingOn: null };
  if (buyerDone) return { state: "pending", waitingOn: "seller" };
  if (sellerDone) return { state: "pending", waitingOn: "buyer" };
  return { state: "todo", waitingOn: null };
}

export function dealStages(offer: DealLike): Stage[] {
  const complete = offer.status === "completed";
  return [
    { key: "accepted", label: "Accepted", state: offer.status === "accepted" || complete ? "done" : "todo", waitingOn: null },
    { key: "paid", label: "Paid", ...pair(complete, Boolean(offer.buyer_paid_at), Boolean(offer.seller_payment_received_at)) },
    { key: "handoff", label: "Handed off", ...pair(complete, Boolean(offer.buyer_received_at), Boolean(offer.seller_delivered_at)) },
    { key: "done", label: "Done", state: complete ? "done" : "todo", waitingOn: null },
  ];
}

/** "2 of 4 steps done. Paid is waiting on the seller. Next: handed off." */
export function dealProgressLabel(offer: DealLike) {
  const stages = dealStages(offer);
  const done = stages.filter((s) => s.state === "done").length;
  if (done === 4) return "All 4 steps done.";
  const pending = stages.filter((s) => s.state === "pending").map((s) => `${s.label} is waiting on the ${s.waitingOn}.`);
  const next = stages.find((s) => s.state === "todo");
  return [`${done} of 4 steps done.`, ...pending, next ? `Next: ${next.label.toLowerCase()}.` : ""].filter(Boolean).join(" ");
}

/**
 * A short note for each stage waiting on someone, from this person's side:
 * what the other person did, and what is left for whoever is being waited on.
 */
export function waitingNotes(offer: DealLike, me: Role, otherFirst: string) {
  const notes: { stage: Stage["key"]; mine: boolean; text: string }[] = [];
  for (const s of dealStages(offer)) {
    if (s.state !== "pending" || !s.waitingOn) continue;
    const mine = s.waitingOn === me;
    if (s.key === "paid") {
      notes.push({
        stage: s.key,
        mine,
        text: mine
          ? me === "seller"
            ? `${otherFirst} marked the payment as sent. Check off Payment received once it arrives.`
            : `${otherFirst} marked the payment as received. Check off Payment sent to confirm.`
          : me === "buyer"
            ? `Waiting for ${otherFirst} to confirm the payment arrived.`
            : `Waiting for ${otherFirst} to mark the payment as sent.`,
      });
    } else if (s.key === "handoff") {
      notes.push({
        stage: s.key,
        mine,
        text: mine
          ? me === "buyer"
            ? `${otherFirst} marked the item as delivered. Check off Item received once you have it.`
            : `${otherFirst} marked the item as received. Check off Item delivered to confirm.`
          : me === "seller"
            ? `Waiting for ${otherFirst} to confirm they received the item.`
            : `Waiting for ${otherFirst} to mark the item as delivered.`,
      });
    }
  }
  return notes;
}
