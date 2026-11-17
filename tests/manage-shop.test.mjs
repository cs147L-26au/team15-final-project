import assert from "node:assert/strict";
import { test } from "node:test";
import * as createShop from "../src/lib/create-shop.ts";
import {
  deleteShop, MAX_COVER_BYTES, setShopPublished, SHOP_MEDIA_BUCKET, updateShop, validateShopFields,
} from "../src/lib/manage-shop.ts";

const baseShop = {
  id: "shop-1",
  user_id: "seller",
  name: "Moving-out sale",
  description: "Old",
  cover_image_path: "seller/shops/shop-1/cover.jpg",
  pickup_location_id: "loc-1",
  is_published: false,
};
const pickup = { id: "loc-1", name: "Green Library", address: "557 Escondido Mall", latitude: 37.4, longitude: -122.1, instructions: "Front steps" };
const photo = new Uint8Array([255, 216, 255, 217]).buffer;

/** Records every write as [action, table, values?, filters] and supports the query chains used. */
function fakeClient({ failOn } = {}) {
  const events = [];
  const builder = (table, action, values) => {
    const filters = {};
    const result = () => {
      events.push([action, table, values ?? null, filters]);
      if (failOn === `${action}:${table}`) return { data: null, error: { message: `${action} ${table} failed` } };
      const data = table === "shops" ? { ...baseShop, ...values } : { id: "new-loc" };
      return { data, error: null };
    };
    const chain = {
      eq(key, value) { filters[key] = value; return chain; },
      select() { return chain; },
      single: async () => result(),
      then(resolve, reject) { return Promise.resolve(result()).then(resolve, reject); },
    };
    return chain;
  };
  const client = {
    from: (table) => ({
      update: (values) => builder(table, "update", values),
      insert: (values) => builder(table, "insert", values),
      delete: () => builder(table, "delete"),
    }),
    storage: {
      from(bucket) {
        assert.equal(bucket, SHOP_MEDIA_BUCKET);
        return {
          upload: async (path) => {
            events.push(["upload", path]);
            return { error: failOn === "upload" ? { message: "Upload failed" } : null };
          },
          remove: async (paths) => {
            events.push(["remove", ...paths]);
            return { error: null };
          },
        };
      },
    },
  };
  return { client, events };
}

test("storage constants match the create-shop flow", () => {
  assert.equal(SHOP_MEDIA_BUCKET, createShop.SHOP_MEDIA_BUCKET);
  assert.equal(MAX_COVER_BYTES, createShop.MAX_COVER_BYTES);
});

test("publishing makes the pickup spot public before the shop goes live", async () => {
  const { client, events } = fakeClient();
  const saved = await setShopPublished(client, baseShop, true);
  assert.equal(saved.is_published, true);
  assert.deepEqual(events.map(([action, table, values]) => [action, table, values]), [
    ["update", "pickup_locations", { is_public: true }],
    ["update", "shops", { is_published: true }],
  ]);
  for (const [, , , filters] of events) assert.equal(filters.user_id, "seller");
});

test("publishing a shop without a pickup spot only updates the shop", async () => {
  const { client, events } = fakeClient();
  await setShopPublished(client, { ...baseShop, pickup_location_id: null }, true);
  assert.deepEqual(events.map(([action, table]) => [action, table]), [["update", "shops"]]);
});

test("a failed pickup update stops the shop from being published", async () => {
  const { client, events } = fakeClient({ failOn: "update:pickup_locations" });
  await assert.rejects(setShopPublished(client, baseShop, true), /pickup_locations failed/);
  assert.equal(events.some(([, table]) => table === "shops"), false);
});

test("replacing the cover uploads a new file, saves it, then removes the old one", async () => {
  const { client, events } = fakeClient();
  const saved = await updateShop(client, baseShop, { name: " New name ", description: "New", pickup, cover: photo });
  const uploaded = events.find(([action]) => action === "upload")[1];
  assert.match(uploaded, /^seller\/shops\/shop-1\/cover-\d+\.jpg$/);
  assert.equal(saved.cover_image_path, uploaded);
  assert.equal(saved.name, "New name");
  assert.deepEqual(events.at(-1), ["remove", baseShop.cover_image_path]);
});

test("existing pickup spots are updated in place and keep the shop's visibility", async () => {
  const { client, events } = fakeClient();
  await updateShop(client, { ...baseShop, is_published: true }, { name: "Shop", description: "", pickup });
  const [, , values, filters] = events.find(([action, table]) => action === "update" && table === "pickup_locations");
  assert.equal(values.is_public, true);
  assert.equal(values.label, "Green Library");
  assert.equal(filters.id, "loc-1");
  assert.equal(events.some(([action]) => action === "upload" || action === "remove"), false);
});

test("removing the pickup spot unlinks it from the shop, then deletes it", async () => {
  const { client, events } = fakeClient();
  await updateShop(client, baseShop, { name: "Shop", description: "", pickup: null });
  const shopUpdate = events.find(([action, table]) => action === "update" && table === "shops");
  assert.equal(shopUpdate[2].pickup_location_id, null);
  assert.deepEqual(events.at(-1).slice(0, 2), ["delete", "pickup_locations"]);
  assert.ok(events.indexOf(shopUpdate) < events.length - 1);
});

test("removing the cover clears the path and deletes the old file", async () => {
  const { client, events } = fakeClient();
  const saved = await updateShop(client, baseShop, { name: "Shop", description: "", pickup, cover: "remove" });
  assert.equal(saved.cover_image_path, null);
  assert.deepEqual(events.at(-1), ["remove", baseShop.cover_image_path]);
});

test("a failed save removes the newly uploaded cover and newly created pickup spot", async () => {
  const { client, events } = fakeClient({ failOn: "update:shops" });
  const shop = { ...baseShop, pickup_location_id: null };
  await assert.rejects(updateShop(client, shop, { name: "Shop", description: "", pickup, cover: photo }), /update shops failed/);
  const uploaded = events.find(([action]) => action === "upload")[1];
  assert.deepEqual(events.slice(-2).map((event) => event.slice(0, 2)), [
    ["remove", uploaded],
    ["delete", "pickup_locations"],
  ]);
  assert.equal(events.some((event) => event[0] === "remove" && event[1] === baseShop.cover_image_path), false);
});

test("invalid fields are rejected before any write", async () => {
  const { client, events } = fakeClient();
  await assert.rejects(updateShop(client, baseShop, { name: "   ", description: "", pickup: null }), /name is required/);
  assert.equal(events.length, 0);
  assert.match(validateShopFields("x".repeat(81), ""), /80 characters/);
  assert.match(validateShopFields("Shop", "x".repeat(501)), /500 characters/);
  assert.equal(validateShopFields("Shop", "Fine"), null);
});

test("deleting a shop removes the row first, then its cover and pickup spot", async () => {
  const { client, events } = fakeClient();
  await deleteShop(client, baseShop);
  assert.deepEqual(events.map((event) => event.slice(0, 2)), [
    ["delete", "shops"],
    ["remove", baseShop.cover_image_path],
    ["delete", "pickup_locations"],
  ]);
});

test("a failed delete leaves the cover and pickup spot alone", async () => {
  const { client, events } = fakeClient({ failOn: "delete:shops" });
  await assert.rejects(deleteShop(client, baseShop), /delete shops failed/);
  assert.equal(events.length, 1);
});
