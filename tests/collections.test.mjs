import assert from "node:assert/strict";
import { test } from "node:test";

import {
  addToCollection,
  COLLECTION_NAME_MAX_LENGTH,
  createCollection,
  diffCollectionIds,
  fetchSavedListings,
  formatListingPrice,
  saveListing,
  summarizeCollections,
  unsaveListing,
  validateCollectionName,
} from "../src/lib/collections.ts";

/** Minimal chainable stand-in for the Supabase client; records each call. */
function fakeClient(responses = {}) {
  const calls = [];
  const client = {
    calls,
    from(table) {
      const call = { table, filters: {} };
      calls.push(call);
      const respond = () => responses[`${call.action}:${table}`] ?? { data: null, error: null };
      const chain = {
        select() { call.action ??= "select"; return chain; },
        insert(values) { call.action = "insert"; call.values = values; return chain; },
        delete() { call.action = "delete"; return chain; },
        update(values) { call.action = "update"; call.values = values; return chain; },
        eq(key, value) { call.filters[key] = value; return chain; },
        order() { return chain; },
        single: async () => respond(),
        maybeSingle: async () => respond(),
        then(resolve, reject) { return Promise.resolve(respond()).then(resolve, reject); },
      };
      return chain;
    },
  };
  return client;
}

const listing = (id, imagePath = null) => ({
  id, name: id, priceCents: 1000, status: "available", imagePath, savedAt: "2026-11-18T00:00:00Z",
});

test("validateCollectionName requires a name within the length limit", () => {
  assert.ok(validateCollectionName("   "));
  assert.ok(validateCollectionName("a".repeat(COLLECTION_NAME_MAX_LENGTH + 1)));
  assert.equal(validateCollectionName("  Dorm ideas  "), null);
});

test("validateCollectionName rejects duplicates ignoring case, except the current name", () => {
  assert.ok(validateCollectionName("dorm IDEAS", ["Dorm ideas"]));
  assert.equal(validateCollectionName("Dorm Ideas", ["Dorm ideas", "Gifts"], "Dorm ideas"), null);
  assert.ok(validateCollectionName("Gifts", ["Dorm ideas", "Gifts"], "Dorm ideas"));
});

test("diffCollectionIds lists collections to add and remove", () => {
  assert.deepEqual(diffCollectionIds(["a", "b"], ["b", "c"]), { add: ["c"], remove: ["a"] });
  assert.deepEqual(diffCollectionIds([], []), { add: [], remove: [] });
});

test("summarizeCollections counts only visible listings and picks the newest photo as cover", () => {
  const saved = [listing("lamp", "u/lamp.jpg"), listing("desk")];
  const [summary] = summarizeCollections(
    [{ id: "c1", name: "Dorm", createdAt: "x", listingIds: ["gone", "desk", "lamp"] }],
    saved,
  );
  assert.equal(summary.itemCount, 2);
  assert.deepEqual(summary.listingIds, ["desk", "lamp"]);
  assert.equal(summary.coverPath, "u/lamp.jpg");
});

test("summarizeCollections keeps up to four photos for the collage, skipping items without one", () => {
  const saved = ["a", "b", "c", "d", "e"].map((id) => listing(id, `u/${id}.jpg`)).concat(listing("plain"));
  const [summary] = summarizeCollections(
    [{ id: "c1", name: "Dorm", createdAt: "x", listingIds: ["plain", "a", "b", "c", "d", "e"] }],
    saved,
  );
  assert.deepEqual(summary.coverPaths, ["u/a.jpg", "u/b.jpg", "u/c.jpg", "u/d.jpg"]);
});

test("summarizeCollections handles an empty collection", () => {
  const [summary] = summarizeCollections([{ id: "c1", name: "Gifts", createdAt: "x", listingIds: [] }], []);
  assert.equal(summary.itemCount, 0);
  assert.equal(summary.coverPath, null);
  assert.deepEqual(summary.coverPaths, []);
});

test("fetchSavedListings skips listings that are no longer visible and sorts photos", async () => {
  const client = fakeClient({
    "select:saved_items": {
      data: [
        { created_at: "t2", listing_id: "gone", listings: null },
        {
          created_at: "t1",
          listing_id: "lamp",
          listings: {
            id: "lamp", name: "Lamp", price_cents: 1500, status: "available",
            listing_images: [{ storage_path: "second.jpg", position: 1 }, { storage_path: "first.jpg", position: 0 }],
          },
        },
      ],
      error: null,
    },
  });
  const result = await fetchSavedListings(client, "me");
  assert.equal(result.length, 1);
  assert.equal(result[0].imagePath, "first.jpg");
  assert.deepEqual(client.calls[0].filters, { user_id: "me" });
});

test("saveListing treats an already-saved listing as success", async () => {
  const client = fakeClient({ "insert:saved_items": { data: null, error: { code: "23505", message: "duplicate" } } });
  await saveListing(client, "me", "lamp");
  assert.deepEqual(client.calls[0].values, { user_id: "me", listing_id: "lamp" });
});

test("saveListing surfaces other errors as Error instances", async () => {
  const client = fakeClient({ "insert:saved_items": { data: null, error: { code: "42501", message: "not allowed" } } });
  await assert.rejects(saveListing(client, "me", "lamp"), /not allowed/);
});

test("unsaveListing deletes only the user's saved row", async () => {
  const client = fakeClient();
  await unsaveListing(client, "me", "lamp");
  assert.equal(client.calls[0].action, "delete");
  assert.deepEqual(client.calls[0].filters, { user_id: "me", listing_id: "lamp" });
});

test("createCollection trims the name and explains duplicates", async () => {
  const ok = fakeClient({
    "insert:collections": { data: { id: "c1", name: "Gifts", created_at: "t" }, error: null },
  });
  const created = await createCollection(ok, "me", "  Gifts ");
  assert.deepEqual(ok.calls[0].values, { user_id: "me", name: "Gifts" });
  assert.deepEqual(created, { id: "c1", name: "Gifts", createdAt: "t", listingIds: [] });

  const dup = fakeClient({ "insert:collections": { data: null, error: { code: "23505", message: "dup" } } });
  await assert.rejects(createCollection(dup, "me", "Gifts"), /already have a collection called "Gifts"/);
});

test("addToCollection ignores an item that is already in the collection", async () => {
  const client = fakeClient({ "insert:collection_items": { data: null, error: { code: "23505", message: "dup" } } });
  await addToCollection(client, "me", "c1", "lamp");
  assert.deepEqual(client.calls[0].values, { collection_id: "c1", user_id: "me", listing_id: "lamp" });
});

test("formatListingPrice shows Free, whole dollars, and cents", () => {
  assert.equal(formatListingPrice(0), "Free");
  assert.equal(formatListingPrice(1500), "$15");
  assert.equal(formatListingPrice(1550), "$15.50");
});
