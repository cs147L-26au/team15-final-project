import assert from "node:assert/strict";
import { test } from "node:test";

import {
  deleteListing,
  formatPriceInput,
  parsePriceCents,
  replaceListingImages,
  replaceListingTags,
  setListingStatus,
  validateListingFields,
} from "../src/lib/manage-listing.ts";

/** Chainable stand-in for the Supabase client that records every call. */
function fakeClient(failures = {}) {
  const calls = [];
  const removed = [];
  let inserts = 0;
  const client = {
    calls,
    removed,
    from(table) {
      const call = { table, filters: {} };
      calls.push(call);
      const respond = () => {
        const key = `${call.action}:${table}`;
        const failure = typeof failures[key] === "function" ? failures[key](call, ++inserts) : failures[key];
        return failure ? { data: null, error: failure } : { data: null, error: null };
      };
      const chain = {
        update(values) { call.action = "update"; call.values = values; return chain; },
        insert(values) { call.action = "insert"; call.values = values; return chain; },
        delete() { call.action = "delete"; return chain; },
        eq(key, value) { call.filters[key] = value; return chain; },
        in(key, values) { call.filters[key] = values; return chain; },
        then(resolve, reject) { return Promise.resolve(respond()).then(resolve, reject); },
      };
      return chain;
    },
    storage: { from: () => ({ remove: async (paths) => { removed.push(...paths); return { error: null }; } }) },
  };
  return client;
}

test("parsePriceCents accepts dollars and cents, blank as free", () => {
  assert.equal(parsePriceCents(""), 0);
  assert.equal(parsePriceCents(" $1,250.5 "), 125050);
  assert.equal(parsePriceCents("12"), 1200);
  assert.equal(parsePriceCents("12.345"), null);
  assert.equal(parsePriceCents("abc"), null);
  assert.equal(parsePriceCents("1000001"), null);
});

test("formatPriceInput round-trips with parsePriceCents", () => {
  for (const cents of [0, 1200, 1250, 99, 100000000]) {
    assert.equal(parsePriceCents(formatPriceInput(cents)), cents);
  }
  assert.equal(formatPriceInput(0), "");
  assert.equal(formatPriceInput(1500), "15");
  assert.equal(formatPriceInput(1550), "15.50");
});

test("validateListingFields trims and reports the first problem", () => {
  assert.deepEqual(validateListingFields({ name: "  Lamp ", price: "15", description: " Works " }), {
    value: { name: "Lamp", description: "Works", priceCents: 1500 },
  });
  assert.match(validateListingFields({ name: " ", price: "", description: "" }).error, /name is required/);
  assert.match(validateListingFields({ name: "Lamp", price: "1.234", description: "" }).error, /valid price/);
  assert.match(validateListingFields({ name: "x".repeat(101), price: "", description: "" }).error, /100 characters/);
});

test("setListingStatus updates only that listing", async () => {
  const client = fakeClient();
  await setListingStatus(client, "l1", "sold");
  assert.deepEqual(client.calls[0], { table: "listings", filters: { id: "l1" }, action: "update", values: { status: "sold" } });
});

test("replaceListingTags removes and adds only the differences", async () => {
  const client = fakeClient();
  await replaceListingTags(client, "l1", ["a", "b"], ["b", "c"]);
  assert.deepEqual(client.calls.map((c) => [c.action, c.filters, c.values ?? null]), [
    ["delete", { listing_id: "l1", tag_id: ["a"] }, null],
    ["insert", {}, [{ listing_id: "l1", tag_id: "c" }]],
  ]);
});

test("replaceListingTags does nothing when tags are unchanged", async () => {
  const client = fakeClient();
  await replaceListingTags(client, "l1", ["a"], ["a"]);
  assert.equal(client.calls.length, 0);
});

test("replaceListingImages rewrites rows in the new order", async () => {
  const client = fakeClient();
  await replaceListingImages(client, "l1", ["old.jpg"], ["b.jpg", "a.jpg"]);
  assert.equal(client.calls[0].action, "delete");
  assert.deepEqual(client.calls[1].values, [
    { listing_id: "l1", storage_path: "b.jpg", position: 0 },
    { listing_id: "l1", storage_path: "a.jpg", position: 1 },
  ]);
});

test("replaceListingImages restores the previous photos if saving fails", async () => {
  const client = fakeClient({
    // Fail the first insert (the new photos), allow the restore.
    "insert:listing_images": (_call, attempt) => (attempt === 1 ? { message: "insert failed" } : null),
  });
  await assert.rejects(replaceListingImages(client, "l1", ["old.jpg"], ["new.jpg"]), /insert failed/);
  assert.deepEqual(client.calls[2].values, [{ listing_id: "l1", storage_path: "old.jpg", position: 0 }]);
});

test("deleteListing deletes the row, then its photo files", async () => {
  const client = fakeClient();
  await deleteListing(client, "l1", ["u/listings/l1/a.jpg"]);
  assert.deepEqual(client.calls[0].filters, { id: "l1" });
  assert.deepEqual(client.removed, ["u/listings/l1/a.jpg"]);
});

test("deleteListing keeps the files when the row cannot be deleted", async () => {
  const client = fakeClient({ "delete:listings": { message: "not allowed" } });
  await assert.rejects(deleteListing(client, "l1", ["a.jpg"]), /not allowed/);
  assert.deepEqual(client.removed, []);
});
