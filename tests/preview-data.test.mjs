import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isPreviewId,
  PREVIEW_COLLECTIONS,
  PREVIEW_LISTINGS,
  PREVIEW_SAVED_IDS,
  PREVIEW_YOU,
  previewBrowseListings,
  previewListing,
  previewMyListings,
  previewPickupSpots,
  previewPostedAt,
  previewSeller,
} from "../src/lib/preview-data.ts";

test("every sample listing has a seller with a pickup spot and a preview id", () => {
  for (const listing of PREVIEW_LISTINGS) {
    assert.ok(isPreviewId(listing.id), listing.id);
    assert.ok(previewSeller(listing.sellerId)?.pickup, listing.id);
  }
  assert.equal(isPreviewId("3f1c-real-uuid"), false);
  assert.equal(isPreviewId(undefined), false);
});

test("Browse shows other people's listings newest first; My items shows the guest's", () => {
  const browse = previewBrowseListings();
  assert.ok(browse.length > 0);
  assert.ok(browse.every((l) => l.sellerId !== PREVIEW_YOU));
  assert.deepEqual(browse.map((l) => l.hoursAgo), [...browse.map((l) => l.hoursAgo)].sort((a, b) => a - b));
  const mine = previewMyListings();
  assert.ok(mine.length > 0);
  assert.ok(mine.every((l) => l.sellerId === PREVIEW_YOU));
});

test("map spots only list items still for sale, busiest first", () => {
  const spots = previewPickupSpots();
  assert.ok(spots.length > 0);
  const listed = spots.flatMap((s) => s.listings);
  assert.ok(listed.every((l) => l.status !== "sold"));
  assert.equal(listed.length, PREVIEW_LISTINGS.filter((l) => l.status !== "sold").length);
  for (let i = 1; i < spots.length; i++) assert.ok(spots[i - 1].listings.length >= spots[i].listings.length);
});

test("saved items and collections point at real sample listings", () => {
  for (const id of [...PREVIEW_SAVED_IDS, ...PREVIEW_COLLECTIONS.flatMap((c) => c.listingIds)]) {
    assert.ok(previewListing(id), id);
  }
});

test("posted time is relative to now", () => {
  const listing = PREVIEW_LISTINGS[0];
  const now = Date.parse("2026-11-19T12:00:00Z");
  assert.equal(previewPostedAt(listing, now), new Date(now - listing.hoursAgo * 3_600_000).toISOString());
});
