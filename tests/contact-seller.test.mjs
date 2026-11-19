import assert from "node:assert/strict";
import { test } from "node:test";

import {
  mapsSearchUrl,
  normalizeContactEmail,
  sellerEmailUrl,
  validateContactEmail,
  venmoProfileUrl,
} from "../src/lib/contact-seller.ts";

test("contact email is optional, trimmed, and must look like an email", () => {
  assert.equal(validateContactEmail("   "), null);
  assert.equal(validateContactEmail(" Gil@Stanford.edu "), null);
  assert.equal(normalizeContactEmail(" Gil@Stanford.edu "), "gil@stanford.edu");
  assert.ok(validateContactEmail("gil@stanford"));
  assert.ok(validateContactEmail("gil stanford.edu"));
  assert.ok(validateContactEmail(`${"a".repeat(250)}@x.co`));
});

test("seller email link pre-fills subject and a greeting with the first name", () => {
  const url = sellerEmailUrl("gil@stanford.edu", "Desk lamp & bulb", "Gil Silva");
  assert.ok(url.startsWith("mailto:gil@stanford.edu?subject="));
  const params = new URLSearchParams(url.split("?")[1]);
  assert.equal(params.get("subject"), "Selli: Desk lamp & bulb");
  assert.match(params.get("body"), /^Hi Gil,/);
  assert.match(params.get("body"), /"Desk lamp & bulb"/);
});

test("seller email link falls back to a neutral greeting", () => {
  const params = new URLSearchParams(sellerEmailUrl("a@b.co", "Mug", null).split("?")[1]);
  assert.match(params.get("body"), /^Hi,/);
});

test("Venmo and Maps links are built safely", () => {
  assert.equal(venmoProfileUrl("@gil-silva"), "https://venmo.com/u/gil-silva");
  assert.match(mapsSearchUrl({ address: "Roble Hall", latitude: 37.42, longitude: -122.17 }), /query=37\.42%2C-122\.17$/);
  assert.match(mapsSearchUrl({ address: "Roble Hall", latitude: null, longitude: null }), /query=Roble%20Hall$/);
});
