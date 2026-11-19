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
