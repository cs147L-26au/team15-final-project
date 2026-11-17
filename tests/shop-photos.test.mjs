import assert from "node:assert/strict";
import { test } from "node:test";
import { createShopWithPickup, MAX_COVER_BYTES, SHOP_MEDIA_BUCKET } from "../src/lib/create-shop.ts";

const photo = new Uint8Array([255, 216, 255, 217]).buffer;
const input = {
  userId: "seller", name: "Shop", description: "Test", cover: photo,
  pickup: { id: "place", name: "Library", address: "Stanford", latitude: 37.4, longitude: -122.1, instructions: "Entrance" },
};

function mockStorage({ uploadFails = false, updateFails = false, cleanupFails = false } = {}) {
  const events = [];
  const shop = { id: "new-shop", user_id: "seller", cover_image_path: null };
  const client = {
    from(table) {
      return {
        insert: () => ({ select: () => ({ single: async () => ({ data: table === "shops" ? shop : { id: "new-location" }, error: null }) }) }),
        update: (values) => ({ eq: () => ({ eq: () => ({ select: () => ({ single: async () => {
          events.push(["link", values.cover_image_path]);
          return updateFails ? { error: { message: "Link failed" } } : { data: { ...shop, ...values }, error: null };
        } }) }) }) }),
        delete: () => ({ eq: (_key, id) => ({ eq: async (_owner, userId) => {
          events.push(["delete", table, id, userId]);
          return { error: null };
        } }) }),
      };
    },
    storage: {
      from(bucket) {
        assert.equal(bucket, SHOP_MEDIA_BUCKET);
        return {
          upload: async (path, bytes, options) => {
            events.push(["upload", path]);
            assert.equal(bytes, photo);
            assert.deepEqual(options, { contentType: "image/jpeg", upsert: false });
            return { error: uploadFails ? { message: "Upload failed" } : null };
          },
          remove: async (paths) => {
            events.push(["remove", ...paths]);
            return { error: cleanupFails ? { message: "Offline" } : null };
          },
        };
      },
    },
  };
  return { client, events };
}

test("cover is uploaded under the seller's new shop and its path is persisted", async () => {
  const { client, events } = mockStorage();
  const saved = await createShopWithPickup(client, input);
  assert.equal(saved.cover_image_path, "seller/shops/new-shop/cover.jpg");
  assert.deepEqual(events, [["upload", saved.cover_image_path], ["link", saved.cover_image_path]]);
});

for (const failure of ["upload", "link"]) {
  test(`${failure} failure removes the new cover, shop and location so retry can start cleanly`, async () => {
    const { client, events } = mockStorage({ uploadFails: failure === "upload", updateFails: failure === "link" });
    await assert.rejects(createShopWithPickup(client, input), failure === "upload" ? /upload/i : /Link failed/);
    assert.deepEqual(events.slice(-3), [
      ["remove", "seller/shops/new-shop/cover.jpg"],
      ["delete", "shops", "new-shop", "seller"],
      ["delete", "pickup_locations", "new-location", "seller"],
    ]);
  });
}

test("cleanup failures are reported and do not prevent remaining cleanup", async () => {
  const { client, events } = mockStorage({ updateFails: true, cleanupFails: true });
  await assert.rejects(createShopWithPickup(client, input), /Check My shops before retrying/);
  assert.equal(events.at(-1)[1], "pickup_locations");
});

test("empty and oversized photos are rejected before creating any records", async () => {
  const client = { from: () => { throw new Error("Unexpected database write"); } };
  for (const cover of [new ArrayBuffer(0), new ArrayBuffer(MAX_COVER_BYTES + 1)]) {
    await assert.rejects(createShopWithPickup(client, { ...input, cover }), /smaller than 6 MB/);
  }
});
