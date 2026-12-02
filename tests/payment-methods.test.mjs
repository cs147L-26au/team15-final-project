import assert from "node:assert/strict";
import { test } from "node:test";

import {
  formatPaymentSummary,
  normalizeVenmoUsername,
  paymentChanges,
  toPaymentMethods,
  validateVenmoUsername,
} from "../src/lib/payment-methods.ts";

test("normalizeVenmoUsername strips whitespace and leading @", () => {
  assert.equal(normalizeVenmoUsername("  @gil-silva "), "gil-silva");
  assert.equal(normalizeVenmoUsername("@@gil_silva"), "gil_silva");
  assert.equal(normalizeVenmoUsername(""), "");
});

test("validateVenmoUsername allows empty and valid usernames", () => {
  assert.equal(validateVenmoUsername(""), null);
  assert.equal(validateVenmoUsername("@gil-silva"), null);
  assert.equal(validateVenmoUsername("Gil_Silva-26"), null);
});

test("validateVenmoUsername rejects usernames the database would reject", () => {
  assert.ok(validateVenmoUsername("gil"));
  assert.ok(validateVenmoUsername("gil silva"));
  assert.ok(validateVenmoUsername("gil.silva"));
  assert.ok(validateVenmoUsername("a".repeat(31)));
});

test("toPaymentMethods drops unknown values and duplicates in display order", () => {
  assert.deepEqual(toPaymentMethods(["zelle", "bitcoin", "cash", "zelle"]), ["cash", "zelle"]);
  assert.deepEqual(toPaymentMethods(null), []);
});

test("formatPaymentSummary includes the Venmo username when present", () => {
  assert.equal(formatPaymentSummary(["venmo", "cash"], "gil-silva"), "Cash · Venmo @gil-silva");
  assert.equal(formatPaymentSummary(["venmo"], null), "Venmo");
  assert.equal(formatPaymentSummary([], "gil-silva"), null);
});

test("paymentChanges clears the username when Venmo is not selected", () => {
  assert.deepEqual(paymentChanges(["cash"], "@gil-silva"), {
    payment_methods: ["cash"],
    venmo_username: null,
  });
  assert.deepEqual(paymentChanges(["venmo", "cash"], " @gil-silva "), {
    payment_methods: ["cash", "venmo"],
    venmo_username: "gil-silva",
  });
  assert.deepEqual(paymentChanges(["venmo"], "  "), {
    payment_methods: ["venmo"],
    venmo_username: null,
  });
});

test("new methods keep cash, Venmo and Zelle in their old order", async () => {
  const { PAYMENT_METHODS } = await import("../src/lib/payment-methods.ts");
  assert.deepEqual(PAYMENT_METHODS, ["cash", "venmo", "cashapp", "paypal", "zelle", "applepay"]);
});

test("formatPaymentSummary puts the preferred method first", () => {
  assert.equal(
    formatPaymentSummary(["cash", "venmo", "zelle"], "gil-silva", "zelle"),
    "Zelle (preferred) · Cash · Venmo @gil-silva",
  );
});

test("normalizeHandle strips pasted decoration", async () => {
  const { normalizeHandle } = await import("../src/lib/payment-methods.ts");
  assert.equal(normalizeHandle("cashapp", " $$gilsilva "), "gilsilva");
  assert.equal(normalizeHandle("cashapp", "https://cash.app/$gilsilva"), "gilsilva");
  assert.equal(normalizeHandle("paypal", "paypal.me/GilSilva/12"), "GilSilva");
  assert.equal(normalizeHandle("venmo", "@gil-silva"), "gil-silva");
});

test("validateHandle checks each app's format", async () => {
  const { validateHandle } = await import("../src/lib/payment-methods.ts");
  assert.equal(validateHandle("cashapp", "$gil26"), null);
  assert.ok(validateHandle("cashapp", "$1234"));
  assert.equal(validateHandle("paypal", "GilSilva"), null);
  assert.ok(validateHandle("paypal", "gil.silva"));
  assert.equal(validateHandle("zelle", "gil@stanford.edu"), null);
  assert.equal(validateHandle("applepay", "(650) 555-0123"), null);
  assert.ok(validateHandle("zelle", "gil"));
});

test("paymentLink prefills amounts where the app allows it", async () => {
  const { paymentLink } = await import("../src/lib/payment-methods.ts");
  const venmo = paymentLink("venmo", "@gil-silva", 1250, "Selli: Desk lamp");
  assert.equal(venmo.url, "venmo://paycharge?txn=pay&recipients=gil-silva&amount=12.50&note=Selli%3A%20Desk%20lamp");
  assert.ok(venmo.fallbackUrl.startsWith("https://venmo.com/gil-silva?txn=pay&amount=12.50"));
  assert.equal(paymentLink("cashapp", "$gil26", 2000, "").url, "https://cash.app/$gil26/20");
  assert.equal(paymentLink("paypal", "GilSilva", 999, "").url, "https://paypal.me/GilSilva/9.99USD");
  assert.equal(paymentLink("zelle", "gil@stanford.edu", 1000, ""), null);
  assert.equal(paymentLink("cash", "x", 1000, ""), null);
  assert.equal(paymentLink("venmo", null, 1000, ""), null);
});
