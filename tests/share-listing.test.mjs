import assert from "node:assert/strict";
import { test } from "node:test";

import {
  hasSharedListing,
  listingShareMessage,
  rememberSharedListing,
  takeSharedListing,
} from "../src/lib/share-listing.ts";

const URL = "cs147l-26au-team15://item-detail?id=abc";

test("share message has the name, price, pickup, and link", () => {
  assert.equal(
    listingShareMessage({ name: " Mini fridge ", priceCents: 8000, status: "available", pickupName: "Tresidder Union" }, URL),
    `Mini fridge, $80, on Selli\nPickup: Tresidder Union\nOpen in Selli: ${URL}`,
  );
});

test("share message marks free, cents, reserved, and sold items", () => {
  assert.match(listingShareMessage({ name: "Fan", priceCents: 0, status: "available", pickupName: null }, URL), /^Fan, Free, on Selli\n/);
  assert.match(
    listingShareMessage({ name: "Lamp", priceCents: 1550, status: "reserved", pickupName: null }, URL),
    /^Lamp, \$15\.50 \(reserved\), on Selli/,
  );
  assert.match(listingShareMessage({ name: "Desk", priceCents: 3000, status: "sold", pickupName: null }, URL), /\(sold\)/);
});

test("share message leaves out the pickup line when there is no public spot", () => {
  assert.doesNotMatch(listingShareMessage({ name: "Desk", priceCents: 3000, status: "available", pickupName: null }, URL), /Pickup/);
});

test("a shared listing is opened once after sign-in", () => {
  assert.equal(hasSharedListing(), false);
  rememberSharedListing("abc");
  assert.equal(hasSharedListing(), true);
  assert.equal(takeSharedListing(), "abc");
  assert.equal(takeSharedListing(), null);
});
