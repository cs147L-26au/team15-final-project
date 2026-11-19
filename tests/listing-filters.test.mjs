import assert from "node:assert/strict";
import { test } from "node:test";

import {
  applyListingFilters,
  countActiveFilters,
  DEFAULT_FILTERS,
  hasActiveFilters,
  toggleValue,
} from "../src/lib/listing-filters.ts";

const listing = (name, priceCents, extra = {}) => ({
  name,
  priceCents,
  condition: "good",
  status: "available",
  tags: [],
  createdAt: "2026-11-01T00:00:00Z",
  ...extra,
});

const lamp = listing("Desk lamp", 1500, { tags: ["Decor"], condition: "like_new", createdAt: "2026-11-03T00:00:00Z" });
const couch = listing("Couch", 8000, { tags: ["Furniture"], status: "reserved", createdAt: "2026-11-02T00:00:00Z" });
const mug = listing("Mug", 0, { tags: ["Kitchenware", "Free"], condition: "new", createdAt: "2026-11-04T00:00:00Z" });
const bike = listing("Bike", 12000, { status: "sold", condition: "fair", createdAt: "2026-11-01T00:00:00Z" });
const all = [lamp, couch, mug, bike];
const names = (items) => items.map((i) => i.name);

test("default filters show everything, newest first", () => {
  assert.deepEqual(names(applyListingFilters(all, DEFAULT_FILTERS)), ["Mug", "Desk lamp", "Couch", "Bike"]);
});

test("search matches names and categories, ignoring case and spaces", () => {
  assert.deepEqual(names(applyListingFilters(all, DEFAULT_FILTERS, "  LAMP ")), ["Desk lamp"]);
  assert.deepEqual(names(applyListingFilters(all, DEFAULT_FILTERS, "furn")), ["Couch"]);
});

test("category filter keeps listings with that tag", () => {
  assert.deepEqual(names(applyListingFilters(all, { ...DEFAULT_FILTERS, tag: "kitchenware" })), ["Mug"]);
});

test("price filters include the boundary and free items", () => {
  assert.deepEqual(names(applyListingFilters(all, { ...DEFAULT_FILTERS, price: "free" })), ["Mug"]);
  assert.deepEqual(names(applyListingFilters(all, { ...DEFAULT_FILTERS, price: "under_25" })), ["Mug", "Desk lamp"]);
  assert.deepEqual(
    names(applyListingFilters([listing("Exactly 25", 2500)], { ...DEFAULT_FILTERS, price: "under_25" })),
    [],
  );
});

test("condition and availability accept any of the selected values", () => {
  assert.deepEqual(
    names(applyListingFilters(all, { ...DEFAULT_FILTERS, conditions: ["new", "fair"] })),
    ["Mug", "Bike"],
  );
  assert.deepEqual(
    names(applyListingFilters(all, { ...DEFAULT_FILTERS, statuses: ["available"] })),
    ["Mug", "Desk lamp"],
  );
});

test("sorting by price breaks ties by newest", () => {
  const twin = listing("Older lamp", 1500, { createdAt: "2026-10-01T00:00:00Z" });
  assert.deepEqual(
    names(applyListingFilters([...all, twin], { ...DEFAULT_FILTERS, sort: "price_asc" })),
    ["Mug", "Desk lamp", "Older lamp", "Couch", "Bike"],
  );
  assert.deepEqual(names(applyListingFilters(all, { ...DEFAULT_FILTERS, sort: "price_desc" })), ["Bike", "Couch", "Desk lamp", "Mug"]);
});

test("filters combine and do not change the original list", () => {
  const before = names(all);
  const result = applyListingFilters(all, { ...DEFAULT_FILTERS, price: "under_100", statuses: ["available", "reserved"], sort: "price_desc" }, "o");
  // "o" matches Couch by name and Desk lamp by its "Decor" category; Mug is free but has no "o".
  assert.deepEqual(names(result), ["Couch", "Desk lamp"]);
  assert.deepEqual(names(all), before);
});

test("countActiveFilters counts sheet filters but not the category chip", () => {
  assert.equal(countActiveFilters(DEFAULT_FILTERS), 0);
  assert.equal(countActiveFilters({ ...DEFAULT_FILTERS, tag: "Decor" }), 0);
  assert.equal(
    countActiveFilters({ ...DEFAULT_FILTERS, sort: "price_asc", price: "free", conditions: ["new", "good"], statuses: ["sold"] }),
    4,
  );
});

test("hasActiveFilters includes category and search", () => {
  assert.equal(hasActiveFilters(DEFAULT_FILTERS), false);
  assert.equal(hasActiveFilters(DEFAULT_FILTERS, "  "), false);
  assert.equal(hasActiveFilters(DEFAULT_FILTERS, "lamp"), true);
  assert.equal(hasActiveFilters({ ...DEFAULT_FILTERS, tag: "Decor" }), true);
});

test("toggleValue adds and removes", () => {
  assert.deepEqual(toggleValue(["new"], "good"), ["new", "good"]);
  assert.deepEqual(toggleValue(["new", "good"], "new"), ["good"]);
});
