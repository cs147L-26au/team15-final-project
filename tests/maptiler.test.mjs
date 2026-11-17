import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePlaces, searchPickupLocations } from "../src/lib/maptiler.ts";
import { createShopWithPickup } from "../src/lib/create-shop.ts";

test("keeps valid coordinates in longitude/latitude order and skips unusable results", () => {
  assert.deepEqual(parsePlaces({ features: [
    { id: "green", text: "Green Library", place_name: "Green Library, Stanford", center: [-122.169, 37.427] },
    { id: "no-label", center: [-122, 37] },
    { id: "bad-coordinates", place_name: "Bad", center: [181, 37] },
    { id: "bad-type", place_name: "Bad", center: ["-122", 37] },
  ] }), [{ id: "green", name: "Green Library", address: "Green Library, Stanford", longitude: -122.169, latitude: 37.427 }]);
  assert.deepEqual(parsePlaces({ features: [] }), []);
  assert.throws(() => parsePlaces({ error: "unavailable" }), /unexpected response/);
});

test("encodes search text, includes POIs, and sends the restricted mobile User-Agent", async () => {
  process.env.EXPO_PUBLIC_MAPTILER_API_KEY = "test-key";
  let calls = 0;
  await searchPickupLocations(" Green Library / Stanford? ", undefined, async (input, options) => {
    calls++;
    const url = new URL(input);
    assert.equal(url.hostname, "api.maptiler.com");
    assert.equal(decodeURIComponent(url.pathname), "/geocoding/Green Library / Stanford?.json");
    assert.equal(url.searchParams.get("types"), "address,poi");
    assert.equal(url.searchParams.get("autocomplete"), "false");
    assert.equal(url.searchParams.get("country"), "us");
    assert.equal(options.headers["User-Agent"], "Selli/1.0");
    return Response.json({ features: [] });
  });
  assert.equal(calls, 1);
});

test("invalid input or missing configuration makes no network request", async () => {
  const unexpectedFetch = () => { throw new Error("Should not fetch"); };
  await assert.rejects(searchPickupLocations(" ", undefined, unexpectedFetch), /two characters/);
  delete process.env.EXPO_PUBLIC_MAPTILER_API_KEY;
  await assert.rejects(searchPickupLocations("Stanford", undefined, unexpectedFetch), /not configured/);
});

test("reports key restrictions, quota exhaustion, server failures and offline state without exposing the key", async () => {
  process.env.EXPO_PUBLIC_MAPTILER_API_KEY = "private-test-value";
  for (const [status, message] of [[403, /User-Agent/], [429, /usage limit/], [500, /temporarily unavailable/]]) {
    await assert.rejects(searchPickupLocations("Stanford", undefined, async () => new Response(null, { status })), message);
  }
  await assert.rejects(searchPickupLocations("Stanford", undefined, async () => { throw new Error("URL with private-test-value"); }), (error) => {
    assert.match(error.message, /connection/);
    assert.equal(error.message.includes("private-test-value"), false);
    return true;
  });
});

test("handles invalid JSON and preserves cancellation", async () => {
  process.env.EXPO_PUBLIC_MAPTILER_API_KEY = "test-key";
  await assert.rejects(searchPickupLocations("Stanford", undefined, async () => new Response("not json")), /unreadable/);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(searchPickupLocations("Stanford", controller.signal, async (_url, options) => {
    assert.equal(options.signal, controller.signal);
    throw new DOMException("Aborted", "AbortError");
  }), { name: "AbortError" });
});

test("a rejected shop save removes only the location created by that attempt", async () => {
  const deleted = [];
  const client = {
    from(table) {
      return {
        insert: () => ({ select: () => ({ single: async () => table === "pickup_locations"
          ? { data: { id: "new-location" }, error: null }
          : { data: null, error: { message: "Shop insert failed" } } }) }),
        delete: () => ({ eq: (column, value) => ({ eq: async (ownerColumn, ownerValue) => {
          deleted.push({ table, column, value, ownerColumn, ownerValue });
          return { error: null };
        } }) }),
      };
    },
  };
  await assert.rejects(createShopWithPickup(client, {
    userId: "seller", name: "My shop", description: "",
    pickup: { id: "place", name: "Library", address: "Stanford", latitude: 37, longitude: -122, instructions: "Entrance" },
  }), /Shop insert failed/);
  assert.deepEqual(deleted, [{ table: "pickup_locations", column: "id", value: "new-location", ownerColumn: "user_id", ownerValue: "seller" }]);
});
