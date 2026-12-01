import assert from "node:assert/strict";
import { test } from "node:test";

import { REPORT_REASONS, submitReport } from "../src/lib/reports.ts";

function fakeClient(error = null) {
  const calls = [];
  return {
    calls,
    from: (table) => ({
      insert: async (row) => {
        calls.push({ table, row });
        return { error };
      },
    }),
  };
}

test("reasons match the database check constraint", () => {
  assert.deepEqual(
    REPORT_REASONS.map((r) => r.value),
    ["prohibited", "scam", "offensive", "no_show", "other"],
  );
});

test("submitReport inserts a trimmed report about a listing and its seller", async () => {
  const client = fakeClient();
  await submitReport(client, { listingId: "l1", userId: "u1" }, "scam", "  photos are fake  ");
  assert.deepEqual(client.calls, [
    { table: "reports", row: { listing_id: "l1", reported_user_id: "u1", reason: "scam", details: "photos are fake" } },
  ]);
});

test("'Something else' needs a description", async () => {
  await assert.rejects(() => submitReport(fakeClient(), { userId: "u1" }, "other", "  "), /Describe what happened/);
});

test("database errors are surfaced", async () => {
  await assert.rejects(() => submitReport(fakeClient(new Error("offline")), { listingId: "l1" }, "prohibited", ""), /offline/);
});
