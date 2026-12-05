import assert from "node:assert/strict";
import test from "node:test";

import { keysToMarkSeen, momentFor, pendingMoments } from "../src/lib/deal-moments.ts";

const NOW = Date.parse("2026-12-04T12:00:00Z");
const hoursAgo = (h) => new Date(NOW - h * 3_600_000).toISOString();
const offer = (over) => ({
  id: "o1",
  status: "accepted",
  buyer_id: "buyer",
  seller_id: "seller",
  accepted_at: hoursAgo(1),
  completed_at: null,
  ...over,
});

test("a fresh accepted deal is a moment for both sides", () => {
  assert.equal(momentFor(offer(), "buyer", NOW)?.role, "buyer");
  assert.equal(momentFor(offer(), "seller", NOW)?.role, "seller");
  assert.equal(momentFor(offer(), "someone-else", NOW), null);
});

test("finished deals show the completed moment, and old deals show nothing", () => {
  assert.equal(momentFor(offer({ status: "completed", completed_at: hoursAgo(2) }), "buyer", NOW)?.kind, "completed");
  assert.equal(momentFor(offer({ accepted_at: hoursAgo(100) }), "buyer", NOW), null);
  assert.equal(momentFor(offer({ status: "pending" }), "buyer", NOW), null);
});

test("seen moments are skipped, and seeing completed covers accepted", () => {
  const done = offer({ status: "completed", completed_at: hoursAgo(1) });
  const [moment] = pendingMoments([done], "seller", new Set(), NOW);
  assert.equal(moment.key, "o1:completed");
  assert.deepEqual(keysToMarkSeen(moment), ["o1:completed", "o1:accepted"]);
  assert.equal(pendingMoments([done], "seller", new Set(keysToMarkSeen(moment)), NOW).length, 0);
});
