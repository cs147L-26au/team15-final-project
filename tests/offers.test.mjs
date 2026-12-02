import assert from "node:assert/strict";
import { test } from "node:test";

import {
  currentStatus,
  describeEvent,
  needsAction,
  openOfferOn,
  statusLabel,
  timeLeftLabel,
  whoseTurn,
} from "../src/lib/offers.ts";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const hours = (h) => new Date(NOW + h * 3_600_000).toISOString();
const offer = (extra = {}) => ({
  id: "o1",
  listing_id: "l1",
  buyer_id: "buyer",
  seller_id: "seller",
  amount_cents: 1500,
  status: "pending",
  expires_at: hours(48),
  buyer_paid_at: null,
  buyer_received_at: null,
  seller_delivered_at: null,
  seller_payment_received_at: null,
  ...extra,
});

test("open offers past their deadline read as expired", () => {
  assert.equal(currentStatus(offer({ expires_at: hours(-1) }), NOW), "expired");
  assert.equal(currentStatus(offer({ status: "accepted", expires_at: hours(-1) }), NOW), "accepted");
});

test("whose turn follows pending and countered", () => {
  assert.equal(whoseTurn(offer(), NOW), "seller");
  assert.equal(whoseTurn(offer({ status: "countered" }), NOW), "buyer");
  assert.equal(whoseTurn(offer({ status: "declined" }), NOW), null);
});

test("needsAction covers your turn and unchecked steps of an accepted deal", () => {
  assert.equal(needsAction(offer(), "seller", NOW), true);
  assert.equal(needsAction(offer(), "buyer", NOW), false);
  const accepted = offer({ status: "accepted", buyer_paid_at: hours(-1), buyer_received_at: hours(-1) });
  assert.equal(needsAction(accepted, "buyer", NOW), false);
  assert.equal(needsAction(accepted, "seller", NOW), true);
  assert.equal(needsAction(offer(), "stranger", NOW), false);
});

test("status labels read from each side", () => {
  assert.equal(statusLabel(offer(), "seller", NOW), "New offer: your turn");
  assert.equal(statusLabel(offer(), "buyer", NOW), "Waiting for the seller");
  assert.equal(statusLabel(offer({ status: "completed" }), "buyer", NOW), "Bought");
  assert.equal(statusLabel(offer({ status: "completed" }), "seller", NOW), "Sold");
});

test("timeLeftLabel", () => {
  assert.equal(timeLeftLabel(hours(48), NOW), "2 days left");
  assert.equal(timeLeftLabel(hours(27), NOW), "1d 3h left");
  assert.equal(timeLeftLabel(hours(5), NOW), "5 hours left");
  assert.equal(timeLeftLabel(hours(0.2), NOW), "12 minutes left");
  assert.equal(timeLeftLabel(hours(-1), NOW), "Expired");
});

test("describeEvent names the person who acted", () => {
  const names = { seller: "Sam Seller" };
  assert.equal(describeEvent({ kind: "offered", actor_id: "buyer", amount_cents: 1500 }, "buyer", names), "You offered $15");
  assert.equal(describeEvent({ kind: "countered", actor_id: "seller", amount_cents: 1850 }, "buyer", names), "Sam countered at $18.50");
  assert.equal(describeEvent({ kind: "expired", actor_id: null, amount_cents: null }, "buyer", names), "The offer expired");
  assert.equal(describeEvent({ kind: "paid", actor_id: "buyer", amount_cents: null }, "buyer", names), "You checked off payment sent");
});

test("openOfferOn finds your live offer on a listing", () => {
  const list = [offer({ status: "declined" }), offer({ id: "o2" })];
  assert.equal(openOfferOn(list, "l1", "buyer", NOW).id, "o2");
  assert.equal(openOfferOn(list, "l1", "seller", NOW), null);
  assert.equal(openOfferOn([offer({ expires_at: hours(-1) })], "l1", "buyer", NOW), null);
});
