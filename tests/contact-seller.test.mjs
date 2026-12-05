import assert from "node:assert/strict";
import { test } from "node:test";

import {
  dealEmailUrl,
  dealSmsUrl,
  formatContactPhone,
  hasContactMethod,
  mapsSearchUrl,
  normalizeContactEmail,
  normalizeContactPhone,
  sellerCallUrl,
  sellerEmailUrl,
  sellerSmsUrl,
  validateContactEmail,
  validateContactPhone,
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

test("contact phone is optional and normalized to +country digits", () => {
  assert.equal(validateContactPhone("  "), null);
  assert.equal(normalizeContactPhone("  "), "");
  for (const typed of ["(650) 555-0123", "650.555.0123", "650 555 0123", "1-650-555-0123", "+1 650 555 0123"]) {
    assert.equal(validateContactPhone(typed), null, typed);
    assert.equal(normalizeContactPhone(typed), "+16505550123", typed);
  }
  assert.equal(normalizeContactPhone("+44 20 7946 0958"), "+442079460958");
  assert.equal(validateContactPhone("+44 20 7946 0958"), null);
});

test("contact phone rejects letters, short numbers, and numbers without a country code", () => {
  assert.ok(validateContactPhone("call me"));
  assert.ok(validateContactPhone("650-CALL-NOW"));
  assert.ok(validateContactPhone("555-0123"));
  assert.ok(validateContactPhone("2079460958123"));
  assert.ok(validateContactPhone("+1 650 555 0123 4567 89"));
  assert.ok(validateContactPhone("650+5550123"));
});

test("phone numbers display in US format when they are US numbers", () => {
  assert.equal(formatContactPhone("+16505550123"), "(650) 555-0123");
  assert.equal(formatContactPhone("+442079460958"), "+442079460958");
});

test("a seller needs an email or a phone to be reachable", () => {
  assert.equal(hasContactMethod({}), false);
  assert.equal(hasContactMethod({ contact_email: "  ", contact_phone: null }), false);
  assert.equal(hasContactMethod({ contact_email: "gil@stanford.edu" }), true);
  assert.equal(hasContactMethod({ contact_email: null, contact_phone: "+16505550123" }), true);
});

test("text and call links use the stored number and the platform's SMS body syntax", () => {
  const ios = sellerSmsUrl("+16505550123", "Desk lamp", "Gil Silva", "ios");
  const android = sellerSmsUrl("+16505550123", "Desk lamp", "Gil Silva", "android");
  assert.ok(ios.startsWith("sms:+16505550123&body="));
  assert.ok(android.startsWith("sms:+16505550123?body="));
  assert.equal(decodeURIComponent(ios.split("body=")[1]), 'Hi Gil, I saw "Desk lamp" on Selli. Is it still available?');
  assert.ok(decodeURIComponent(sellerSmsUrl("+16505550123", "Lamp", null, "ios").split("body=")[1]).startsWith("Hi, "));
  assert.equal(sellerCallUrl("+16505550123"), "tel:+16505550123");
});

test("deal messages ask about the pickup, not whether the item is available", () => {
  const sms = decodeURIComponent(dealSmsUrl("+16505550123", "Desk lamp", "Maya Okafor", "ios"));
  assert.ok(sms.startsWith("sms:+16505550123&body=Hi Maya,"));
  assert.ok(sms.includes("When works for the pickup?"));
  assert.ok(dealSmsUrl("+1", "x", null, "android").startsWith("sms:+1?body="));
  const mail = decodeURIComponent(dealEmailUrl("a@b.co", "Desk lamp", "Alex"));
  assert.ok(mail.startsWith("mailto:a@b.co?subject=Selli: Desk lamp"));
});
