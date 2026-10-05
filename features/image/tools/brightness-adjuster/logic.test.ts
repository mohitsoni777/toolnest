import { test } from "node:test";
import assert from "node:assert/strict";
import { brightnessLut, naturalGamma } from "./logic";

test("zero changes nothing in every mode", () => {
  for (const mode of ["natural", "linear", "shift"] as const) {
    const lut = brightnessLut(0, mode);
    for (let v = 0; v < 256; v++) assert.equal(lut[v], v, `${mode} at ${v}`);
  }
});

test("natural curve brightens midtones and keeps black and white", () => {
  const lut = brightnessLut(20, "natural");
  assert.equal(lut[0], 0);
  assert.equal(lut[255], 255);
  // 255 · (128/255)^(2^-0.4) ≈ 151.
  assert.equal(lut[128], 151);
  const dark = brightnessLut(-50, "natural");
  assert.equal(dark[255], 255);
  assert.ok(dark[128] < 128);
  assert.equal(naturalGamma(100), 0.25);
  assert.equal(naturalGamma(-100), 4);
});

test("linear multiplies and clips highlights", () => {
  const lut = brightnessLut(50, "linear");
  assert.equal(lut[100], 150);
  assert.equal(lut[200], 255);
  assert.equal(brightnessLut(-100, "linear")[200], 0);
});

test("shift adds the same amount everywhere", () => {
  const lut = brightnessLut(-20, "shift");
  assert.equal(lut[100], 49);
  assert.equal(lut[10], 0);
  assert.equal(brightnessLut(20, "shift")[0], 51);
});

test("out-of-range amounts are clamped", () => {
  assert.deepEqual([...brightnessLut(500, "linear")], [...brightnessLut(100, "linear")]);
  assert.deepEqual([...brightnessLut(Number.NaN, "natural")], [...brightnessLut(0, "natural")]);
});
