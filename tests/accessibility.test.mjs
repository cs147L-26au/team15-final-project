import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  formatFontScale,
  parseAccessibilityPreferences,
  resolveReduceMotion,
  resultsAnnouncement,
} from "../src/lib/accessibility.ts";

test("reduce motion follows the phone unless the app overrides it", () => {
  assert.equal(resolveReduceMotion("system", true), true);
  assert.equal(resolveReduceMotion("system", false), false);
  assert.equal(resolveReduceMotion("reduce", false), true);
  assert.equal(resolveReduceMotion("full", true), false);
});

test("stored preferences fall back to defaults when missing or malformed", () => {
  assert.deepEqual(parseAccessibilityPreferences(null), DEFAULT_ACCESSIBILITY_PREFERENCES);
  assert.deepEqual(parseAccessibilityPreferences("not json"), DEFAULT_ACCESSIBILITY_PREFERENCES);
  assert.deepEqual(parseAccessibilityPreferences('{"motion":"fast","announcements":"yes"}'), DEFAULT_ACCESSIBILITY_PREFERENCES);
  assert.deepEqual(parseAccessibilityPreferences('{"motion":"reduce","announcements":false}'), {
    motion: "reduce",
    announcements: false,
  });
  assert.deepEqual(parseAccessibilityPreferences('{"motion":"full"}'), { motion: "full", announcements: true });
});

test("font scale shows as a whole percentage", () => {
  assert.equal(formatFontScale(1), "100%");
  assert.equal(formatFontScale(1.235), "124%");
  assert.equal(formatFontScale(0), "100%");
  assert.equal(formatFontScale(Number.NaN), "100%");
});

test("result counts read naturally", () => {
  assert.equal(resultsAnnouncement(0), "No listings found");
  assert.equal(resultsAnnouncement(1), "1 listing found");
  assert.equal(resultsAnnouncement(12), "12 listings found");
  assert.equal(resultsAnnouncement(2, "pickup spot"), "2 pickup spots found");
});
