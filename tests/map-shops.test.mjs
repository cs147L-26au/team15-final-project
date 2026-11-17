import assert from "node:assert/strict";
import { test } from "node:test";
import { filterMapShops, groupShopPins, hasMapLocation, loadPublishedShops, walkingDirectionsUrl } from "../src/lib/map-shops.ts";
import { campusMapHtml, scriptJson } from "../src/lib/campus-map.ts";

const shop = {
  id: "shop-one", user_id: "seller", is_published: true, name: "Moving-out sale", description: "Furniture and books",
  pickup: { is_public: true, latitude: 37.4275, longitude: -122.1697, label: "Green Library", address: "Stanford, CA" },
};

test("only published shops with valid public pickup coordinates get pins", () => {
  assert.equal(hasMapLocation(shop), true);
  for (const changed of [
    { is_published: false }, { pickup: null },
    { pickup: { ...shop.pickup, is_public: false } },
    { pickup: { ...shop.pickup, latitude: null } },
    { pickup: { ...shop.pickup, longitude: Number.NaN } },
    { pickup: { ...shop.pickup, latitude: 91 } },
  ]) assert.equal(hasMapLocation({ ...shop, ...changed }), false);
});

test("map search includes shop names, descriptions and pickup spots, and excludes drafts", () => {
  const all = [shop, { ...shop, id: "draft", is_published: false }];
  for (const query of ["moving", "BOOKS", "green", " stanford ", ""]) assert.deepEqual(filterMapShops(all, query), [shop]);
  assert.deepEqual(filterMapShops(all, "missing"), []);
});

test("multiple shops at one pickup location remain discoverable through a counted pin", () => {
  const pins = groupShopPins([shop, { ...shop, id: "shop-two" }]);
  assert.equal(pins.length, 1);
  assert.deepEqual(pins[0].shopIds, ["shop-one", "shop-two"]);
  assert.equal(pins[0].longitude, -122.1697);
  assert.equal(pins[0].latitude, 37.4275);
});

test("walking directions use latitude,longitude without needing a Google key or device coordinates", () => {
  const url = new URL(walkingDirectionsUrl(shop));
  assert.equal(url.searchParams.get("destination"), "37.4275,-122.1697");
  assert.equal(url.searchParams.get("travelmode"), "walking");
  assert.equal(url.searchParams.has("origin"), false);
  assert.equal(url.searchParams.has("key"), false);
});

test("the published feed reads all pages, passes cancellation, and never filters to the current owner", async () => {
  const calls = [];
  const controller = new AbortController();
  const client = { from(table) {
    assert.equal(table, "shops");
    return { select(projection) {
      assert.match(projection, /pickup:pickup_locations/);
      return { eq(column, value) {
        assert.equal(column, "is_published"); assert.equal(value, true);
        const chain = {
          order() { return chain; },
          range(start, end) {
            calls.push([start, end]);
            return { abortSignal(signal) {
              assert.equal(signal, controller.signal);
              return Promise.resolve({ data: start === 0 ? Array.from({ length: 200 }, (_, i) => ({ ...shop, id: `shop-${i}` })) : [{ ...shop, id: "last-shop" }], error: null });
            } };
          },
        };
        return chain;
      } };
    } };
  } };
  const result = await loadPublishedShops(client, controller.signal);
  assert.equal(result.length, 201);
  assert.deepEqual(calls, [[0, 199], [200, 399]]);
});

test("seller-entered text cannot break out of an injected map update", () => {
  const payload = { label: '</script><script>alert("x")</script>', unusual: "\u2028\u2029&" };
  const encoded = scriptJson(payload);
  assert.equal(encoded.includes("<"), false);
  assert.equal(encoded.includes("\u2028"), false);
  assert.deepEqual(JSON.parse(encoded), payload);
  const html = campusMapHtml('key"</script>');
  assert.equal(html.includes('key"</script>'), false);
  assert.match(html, /textContent/);
  assert.match(html, /maptiler.com\/resources\/logo.svg/);
});
