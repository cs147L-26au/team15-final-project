import assert from "node:assert/strict";
import { test } from "node:test";

import { parseAppearance, resolveScheme } from "../src/lib/appearance.ts";
import { authColors, darkColors, lightColors } from "../src/theme.ts";

test("parseAppearance falls back to system", () => {
  assert.equal(parseAppearance("dark"), "dark");
  assert.equal(parseAppearance("blue"), "system");
  assert.equal(parseAppearance(null), "system");
});

test("resolveScheme follows the phone only for System", () => {
  assert.equal(resolveScheme("system", "dark"), "dark");
  assert.equal(resolveScheme("system", null), "light");
  assert.equal(resolveScheme("light", "dark"), "light");
  assert.equal(resolveScheme("dark", "light"), "dark");
});

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test("both palettes have the same tokens", () => {
  assert.deepEqual(Object.keys(darkColors).sort(), Object.keys(lightColors).sort());
});

for (const [name, palette] of [["light", lightColors], ["dark", darkColors]]) {
  test(`${name} text pairs meet WCAG AA`, () => {
    const pairs = [
      ["text", "background"], ["text", "surfaceMuted"], ["textBody", "background"], ["textSecondary", "background"],
      ["textSecondary", "surfaceMuted"], ["textMuted", "background"], ["textMuted", "surfaceMuted"],
      ["onPrimary", "primary"], ["onInk", "ink"], ["link", "background"], ["danger", "background"],
      ["onFill", "dangerFill"], ["onFill", "successFill"], ["success", "background"], ["success", "successSurface"],
      ["warning", "warningSurface"], ["link", "accentSurface"], ["text", "selectedFill"],
    ];
    for (const [fg, bg] of pairs) {
      assert.ok(contrast(palette[fg], palette[bg]) >= 4.5, `${name} ${fg} on ${bg}: ${contrast(palette[fg], palette[bg]).toFixed(2)}`);
    }
    assert.ok(contrast(palette.borderStrong, palette.background) >= 3, `${name} borderStrong on background`);
  });
}

// Sign-in and registration: ivory and blush on Cardinal (light) and burgundy (dark).
// Translucent tokens are checked at their blended color over each ground.
function blend(rgba, groundHex) {
  const [r, g, b, a] = rgba.match(/[\d.]+/g).map(Number);
  const ground = [1, 3, 5].map((i) => parseInt(groundHex.slice(i, i + 2), 16));
  return "#" + [r, g, b].map((v, i) => Math.round(a * v + (1 - a) * ground[i]).toString(16).padStart(2, "0")).join("");
}
for (const mode of ["light", "dark"]) {
  test(`auth ${mode} ground meets WCAG`, () => {
    const ground = authColors[mode].ground;
    const fill = blend(authColors.inputFill, ground);
    assert.ok(contrast(authColors.text, ground) >= 4.5, "ivory on ground");
    assert.ok(contrast(authColors.soft, ground) >= 4.5, "blush on ground");
    assert.ok(contrast(authColors.text, fill) >= 4.5, "input text on fill");
    assert.ok(contrast(blend(authColors.placeholder, fill), fill) >= 4.5, "placeholder on fill");
    assert.ok(contrast(blend(authColors.inputBorder, ground), ground) >= 3, "input outline");
    assert.ok(contrast(ground, authColors.text) >= 4.5, "button text on ivory");
  });
}
