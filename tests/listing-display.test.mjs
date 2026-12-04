import assert from "node:assert/strict";
import { test } from "node:test";

import { DEFAULT_LISTING_ICON, formatPostedAgo, listingIconName } from "../src/lib/listing-display.ts";

test("listing icon comes from the first real category", () => {
  assert.equal(listingIconName(["Books"]), "book-outline");
  assert.equal(listingIconName([" furniture "]), "bed-outline");
  // Deal tags only win when there is no category.
  assert.equal(listingIconName(["Free", "Kitchenware"]), "restaurant-outline");
  assert.equal(listingIconName(["Moving sale"]), "cube-outline");
  assert.equal(listingIconName([]), DEFAULT_LISTING_ICON);
  assert.equal(listingIconName(["Something new"]), DEFAULT_LISTING_ICON);
});

test("posted time reads naturally", () => {
  const now = new Date("2026-11-18T20:00:00Z");
  const ago = (ms) => new Date(now.getTime() - ms).toISOString();
  const hour = 3_600_000;
  const day = 24 * hour;
  assert.equal(formatPostedAgo(ago(5 * 60_000), now), "Posted just now");
  assert.equal(formatPostedAgo(ago(-hour), now), "Posted just now"); // clock skew
  assert.equal(formatPostedAgo(ago(hour), now), "Posted 1 hour ago");
  assert.equal(formatPostedAgo(ago(5 * hour), now), "Posted 5 hours ago");
  assert.equal(formatPostedAgo(ago(day + hour), now), "Posted yesterday");
  assert.equal(formatPostedAgo(ago(3 * day), now), "Posted 3 days ago");
  assert.equal(formatPostedAgo(ago(8 * day), now), "Posted 1 week ago");
  assert.equal(formatPostedAgo(ago(20 * day), now), "Posted 2 weeks ago");
  assert.equal(formatPostedAgo("2026-09-02T12:00:00Z", now), "Posted Sep 2");
  assert.equal(formatPostedAgo("2025-09-02T12:00:00Z", now), "Posted Sep 2, 2025");
  assert.equal(formatPostedAgo(null, now), null);
  assert.equal(formatPostedAgo("not a date", now), null);
});

test("tagSummary shows the first tag and a count of the rest", async () => {
  const { tagSummary } = await import("../src/lib/listing-display.ts");
  assert.equal(tagSummary([]), null);
  assert.equal(tagSummary(["Books"]), "Books");
  assert.equal(tagSummary(["Furniture", "Free", "Decor"]), "Furniture +2");
});

test("shortAgo and cardDetail", async () => {
  const { cardDetail, shortAgo } = await import("../src/lib/listing-display.ts");
  const now = new Date("2026-12-04T12:00:00Z");
  assert.equal(shortAgo("2026-12-04T11:30:00Z", now), "Just now");
  assert.equal(shortAgo("2026-12-04T07:00:00Z", now), "5h");
  assert.equal(shortAgo("2026-12-01T12:00:00Z", now), "3d");
  assert.equal(shortAgo("2026-11-20T12:00:00Z", now), "2w");
  assert.equal(cardDetail(["Furniture"], "Huang", "3d"), "Furniture · Huang");
  assert.equal(cardDetail([], null, "3d"), "3d");
});
