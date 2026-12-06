import assert from "node:assert/strict";
import test from "node:test";

import { dealProgressLabel, dealStages, waitingNotes } from "../src/lib/deal-stages.ts";

const deal = (over = {}) => ({
  status: "accepted",
  buyer_paid_at: null,
  buyer_received_at: null,
  seller_delivered_at: null,
  seller_payment_received_at: null,
  ...over,
});

test("a stage is pending until both sides check it off", () => {
  const stages = dealStages(deal({ buyer_paid_at: "x" }));
  assert.equal(stages[1].state, "pending");
  assert.equal(stages[1].waitingOn, "seller");
  assert.equal(dealStages(deal({ buyer_paid_at: "x", seller_payment_received_at: "y" }))[1].state, "done");
  assert.equal(dealStages(deal({ seller_delivered_at: "x" }))[2].waitingOn, "buyer");
  assert.ok(dealStages(deal({ status: "completed" })).every((s) => s.state === "done"));
});

test("the person being waited on gets a prompt; the other side sees who they're waiting on", () => {
  const paid = deal({ buyer_paid_at: "x" });
  const [sellerNote] = waitingNotes(paid, "seller", "Maya");
  assert.equal(sellerNote.mine, true);
  assert.match(sellerNote.text, /Maya marked the payment as sent/);
  const [buyerNote] = waitingNotes(paid, "buyer", "Alex");
  assert.equal(buyerNote.mine, false);
  assert.match(buyerNote.text, /Waiting for Alex/);
  assert.match(dealProgressLabel(paid), /Paid is waiting on the seller/);
});
