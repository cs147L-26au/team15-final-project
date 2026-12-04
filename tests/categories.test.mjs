import assert from "node:assert/strict";
import { test } from "node:test";

import { categoryVisual, listingVisual } from "../src/lib/categories.ts";

test("known tags get their own drawing, matched without regard to case", () => {
  assert.deepEqual(categoryVisual("Furniture"), { art: "furniture", tint: "dorm" });
  assert.deepEqual(categoryVisual(" free "), { art: "free", tint: "free" });
  assert.deepEqual(categoryVisual("Moving sale"), { art: "moving", tint: "transport" });
});

test("All and custom tags", () => {
  assert.deepEqual(categoryVisual(null), { art: "all", tint: "neutral" });
  assert.deepEqual(categoryVisual("Desk lamps"), { art: "tag", tint: "neutral" });
});

test("listingVisual uses the first tag that has a drawing", () => {
  assert.deepEqual(listingVisual(["Desk lamps", "Electronics"]), { art: "electronics", tint: "tech" });
  assert.deepEqual(listingVisual([]), { art: "tag", tint: "neutral" });
});
