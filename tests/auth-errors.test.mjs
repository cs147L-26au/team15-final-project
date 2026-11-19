import assert from "node:assert/strict";
import { test } from "node:test";

import { friendlyAuthError } from "../src/lib/auth-errors.ts";

test("wrong email or password is explained without blaming either", () => {
  assert.match(friendlyAuthError({ code: "invalid_credentials", message: "Invalid login credentials" }, "sign-in"), /don't match/);
  assert.match(friendlyAuthError({ message: "Invalid login credentials" }, "sign-in"), /don't match/);
});

test("unconfirmed email points to the confirmation link", () => {
  assert.match(friendlyAuthError({ code: "email_not_confirmed", message: "Email not confirmed" }, "sign-in"), /Confirm your email/);
});

test("Supabase's hourly email limit gets a plain explanation", () => {
  assert.match(friendlyAuthError({ code: "over_email_send_rate_limit", message: "email rate limit exceeded" }, "sign-up"), /about an hour/);
  assert.match(friendlyAuthError({ message: "email rate limit exceeded", status: 429 }, "sign-up"), /about an hour/);
});

test("request throttling and taken emails are explained", () => {
  assert.match(friendlyAuthError({ status: 429, message: "Too Many Requests" }, "sign-in"), /Wait a minute/);
  assert.match(friendlyAuthError({ code: "user_already_exists", message: "User already registered" }, "sign-up"), /already exists/);
});

test("network failures suggest checking the connection", () => {
  assert.match(friendlyAuthError({ name: "AuthRetryableFetchError", status: 0, message: "Network request failed" }, "sign-in"), /internet connection/);
});

test("unknown errors fall back to a mode-specific message", () => {
  assert.equal(friendlyAuthError({ message: "Something odd" }, "sign-up"), "We couldn't create your account. Please try again.");
  assert.equal(friendlyAuthError({}, "sign-in"), "We couldn't sign you in. Please try again.");
});
