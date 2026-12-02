import assert from "node:assert/strict";
import { test } from "node:test";

import { campusMapHtml, scriptJson } from "../src/lib/campus-map.ts";
import {
  filterSpots,
  groupListingsBySpot,
  groupSpotPins,
  hasCoordinates,
  loadPickupSpots,
  spotsForPin,
  walkingDirectionsUrl,
} from "../src/lib/pickup-spots.ts";

const library = {
  id: "spot-library", label: "Green Library", address: "557 Escondido Mall, Stanford", instructions: "By the bikes",
  latitude: 37.4275, longitude: -122.1697, is_public: true,
};
const roble = { ...library, id: "spot-roble", label: "Roble Hall", address: "374 Santa Teresa St", latitude: 37.426, longitude: -122.175 };

const row = (overrides = {}) => ({
  id: "l1", name: "Desk lamp", price_cents: 1500, status: "available", user_id: "seller", created_at: "2026-11-18T00:00:00Z",
  listing_images: [{ storage_path: "b.jpg", position: 1 }, { storage_path: "a.jpg", position: 0 }],
  pickup: library, legacy: null, ...overrides,
});

test("only public spots with valid coordinates can be mapped", () => {
  assert.equal(hasCoordinates(library), true);
  for (const changed of [{ is_public: false }, { latitude: null }, { longitude: Number.NaN }, { latitude: 91 }]) {
    assert.equal(hasCoordinates({ ...library, ...changed }), false);
  }
  assert.equal(hasCoordinates(null), false);
});

test("listings group under their pickup spot, busiest first, with their first photo", () => {
  const spots = groupListingsBySpot([
    row(),
    row({ id: "l2", name: "Mini fridge", pickup: roble }),
    row({ id: "l3", name: "Rug", pickup: roble, status: "reserved" }),
  ]);
  assert.deepEqual(spots.map((s) => [s.id, s.listings.length]), [["spot-roble", 2], ["spot-library", 1]]);
  assert.equal(spots[1].listings[0].imagePath, "a.jpg");
});

test("sold items, private spots, and unmapped spots are left off the map", () => {
  const spots = groupListingsBySpot([
    row({ status: "sold" }),
    row({ id: "l2", pickup: { ...library, is_public: false } }),
    row({ id: "l3", pickup: { ...library, latitude: null } }),
    row({ id: "l4", pickup: null }),
  ]);
  assert.deepEqual(spots, []);
});

test("older listings fall back to their shop's pickup spot", () => {
  const spots = groupListingsBySpot([row({ pickup: null, legacy: { pickup: roble } })]);
  assert.equal(spots[0].id, "spot-roble");
});

test("search matches spot names, addresses, and items for sale there", () => {
  const spots = groupListingsBySpot([row(), row({ id: "l2", name: "Mini fridge", pickup: roble })]);
  assert.deepEqual(filterSpots(spots, "FRIDGE").map((s) => s.id), ["spot-roble"]);
  assert.deepEqual(filterSpots(spots, "escondido").map((s) => s.id), ["spot-library"]);
  assert.deepEqual(filterSpots(spots, " green ").map((s) => s.id), ["spot-library"]);
  assert.equal(filterSpots(spots, "").length, 2);
  assert.deepEqual(filterSpots(spots, "nothing"), []);
});

test("spots at the same coordinates share one pin that counts all their items", () => {
  const twin = { ...library, id: "spot-twin", label: "Library cafe" };
  const spots = groupListingsBySpot([row(), row({ id: "l2", pickup: twin }), row({ id: "l3", pickup: twin })]);
  const pins = groupSpotPins(spots);
  assert.equal(pins.length, 1);
  assert.deepEqual([...pins[0].spotIds].sort(), ["spot-library", "spot-twin"]);
  assert.equal(pins[0].itemCount, 3);
  const sheetSpots = spotsForPin(spots, "spot-library");
  assert.equal(sheetSpots.reduce((count, spot) => count + spot.listings.length, 0), pins[0].itemCount);
  assert.deepEqual(sheetSpots.map((spot) => spot.id).sort(), ["spot-library", "spot-twin"]);
  assert.deepEqual(spotsForPin(spots, "spot-twin"), sheetSpots);
});

test("a pin's panel follows the current search and never falls back to an unrelated spot", () => {
  const twin = { ...library, id: "spot-twin", label: "Library cafe" };
  const spots = groupListingsBySpot([row(), row({ id: "l2", pickup: twin }), row({ id: "l3", pickup: roble })]);
  const filtered = filterSpots(spots, "cafe");
  assert.deepEqual(spotsForPin(filtered, "spot-twin").map((spot) => spot.id), ["spot-twin"]);
  assert.deepEqual(spotsForPin(filtered, "spot-library"), []);
  assert.deepEqual(spotsForPin(spots, null), []);
  assert.deepEqual(spotsForPin(spots, "deleted-spot"), []);
});

test("walking directions use coordinates without a key or device location", () => {
  const url = new URL(walkingDirectionsUrl(library));
  assert.equal(url.searchParams.get("destination"), "37.4275,-122.1697");
  assert.equal(url.searchParams.get("travelmode"), "walking");
  assert.equal(url.searchParams.has("origin"), false);
});

test("the feed reads every page of listings for sale and passes cancellation", async () => {
  const calls = [];
  const controller = new AbortController();
  const client = { from(table) {
    assert.equal(table, "listings");
    return { select(projection) {
      assert.match(projection, /pickup:pickup_locations/);
      return { in(column, values) {
        assert.equal(column, "status");
        assert.deepEqual(values, ["available", "reserved"]);
        const chain = {
          order() { return chain; },
          range(start, end) {
            calls.push([start, end]);
            return { abortSignal(signal) {
              assert.equal(signal, controller.signal);
              const page = start === 0
                ? Array.from({ length: 500 }, (_, i) => row({ id: `l${i}` }))
                : [row({ id: "last", pickup: roble })];
              return Promise.resolve({ data: page, error: null });
            } };
          },
        };
        return chain;
      } };
    } };
  } };
  const spots = await loadPickupSpots(client, controller.signal);
  assert.deepEqual(calls, [[0, 499], [500, 999]]);
  assert.equal(spots.find((s) => s.id === "spot-library").listings.length, 500);
});

test("seller-entered text cannot break out of an injected map update", () => {
  const payload = { label: '</script><script>alert("x")</script>', unusual: "  &" };
  const encoded = scriptJson(payload);
  assert.equal(encoded.includes("<"), false);
  assert.equal(encoded.includes(" "), false);
  assert.deepEqual(JSON.parse(encoded), payload);
  const html = campusMapHtml('key"</script>');
  assert.equal(html.includes('key"</script>'), false);
  assert.match(html, /textContent/);
});
