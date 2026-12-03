import assert from "node:assert/strict";
import { test } from "node:test";

import {
  MAX_ALERTS,
  addAlert,
  alertMatches,
  keywordProblem,
  normalizeKeyword,
} from "../src/lib/listing-alerts.ts";

test("normalizeKeyword lowercases and collapses punctuation and spaces", () => {
  assert.equal(normalizeKeyword("  Mini-Fridge!! "), "mini fridge");
  assert.equal(normalizeKeyword("IKEA   desk"), "ikea desk");
  assert.equal(normalizeKeyword("café"), "café");
});

test("alertMatches matches the start of a word, like the database", () => {
  assert.ok(alertMatches("Desk chair", "chair"));
  assert.ok(alertMatches("CHAIRS (2)", "chair"));
  assert.ok(alertMatches("Mini-fridge, barely used", "mini fridge"));
  assert.ok(alertMatches("27\" Dell monitor", "Monitor"));
  assert.ok(!alertMatches("Armchair", "chair"));
  assert.ok(!alertMatches("Desk lamp", "chair"));
  assert.ok(!alertMatches("Desk lamp", "!!"));
});

test("keywordProblem explains what's wrong before saving", () => {
  assert.equal(keywordProblem("chair"), null);
  assert.match(keywordProblem("a"), /at least 2/);
  assert.match(keywordProblem("x".repeat(41)), /under 40/);
  assert.match(keywordProblem("Chair!", ["chair"]), /already have an alert for “chair”/);
  const full = Array.from({ length: MAX_ALERTS }, (_, i) => `item ${i}`);
  assert.match(keywordProblem("lamp", full), /up to 20/);
});

function fakeClient(result) {
  const calls = [];
  return {
    calls,
    from: (table) => ({
      insert: (row) => {
        calls.push({ table, row });
        return { select: () => ({ single: async () => result }) };
      },
    }),
  };
}

test("addAlert saves the normalized keyword", async () => {
  const client = fakeClient({
    data: { id: "a1", keyword: "mini fridge", created_at: "2026-12-03T00:00:00Z" },
    error: null,
  });
  const alert = await addAlert(client, " Mini-Fridge ");
  assert.deepEqual(client.calls, [{ table: "listing_alerts", row: { keyword: "mini fridge" } }]);
  assert.deepEqual(alert, { id: "a1", keyword: "mini fridge", createdAt: "2026-12-03T00:00:00Z" });
});

test("addAlert turns database errors into readable messages", async () => {
  await assert.rejects(
    addAlert(fakeClient({ data: null, error: { code: "23505", message: "duplicate" } }), "Chair"),
    /already have an alert for “chair”/,
  );
  await assert.rejects(
    addAlert(fakeClient({ data: null, error: { code: "P0001", message: "You can have up to 20 alerts." } }), "lamp"),
    /up to 20 alerts/,
  );
});

test("in-app alerts read the same as the database's pushes", async () => {
  const { alertNotificationContent, bestMatchingKeyword, formatAlertPrice } = await import(
    "../src/lib/listing-alerts.ts"
  );
  assert.equal(formatAlertPrice(0), "Free");
  assert.equal(formatAlertPrice(2500), "$25");
  assert.equal(formatAlertPrice(1250), "$12.50");
  assert.equal(bestMatchingKeyword("Mini fridge", ["mini", "mini fridge", "desk"]), "mini fridge");
  assert.equal(bestMatchingKeyword("Desk lamp", ["chair"]), null);
  assert.deepEqual(alertNotificationContent({ id: "l1", name: "Dell monitor", priceCents: 4000 }, "monitor"), {
    title: "New listing: Dell monitor",
    body: "$40 · Matches your “monitor” alert",
    data: { type: "listing_alert", listingId: "l1" },
  });
});
