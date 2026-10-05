import { test } from "node:test";
import assert from "node:assert/strict";
import { applyBlur, boxSigma, scaledRadius } from "./logic";

const row = (values: number[]) => {
  const px = new Uint8ClampedArray(values.length * 4);
  values.forEach((v, i) => px.set([v, v, v, 255], i * 4));
  return px;
};
const reds = (px: Uint8ClampedArray) => [...px].filter((_, i) => i % 4 === 0);

test("radius scales with the preview size and is clamped", () => {
  assert.equal(scaledRadius(10, 0.5), 5);
  assert.equal(scaledRadius(500, 1), 100);
  assert.equal(scaledRadius(-3, 1), 0);
  assert.equal(scaledRadius(Number.NaN, 1), 0);
});

test("zero radius leaves pixels untouched", () => {
  const px = row([0, 0, 255, 0, 0]);
  applyBlur(px, 5, 1, "gaussian", 0);
  assert.deepEqual(reds(px), [0, 0, 255, 0, 0]);
});

test("box blur averages its window", () => {
  const px = row([0, 0, 255, 0, 0]);
  applyBlur(px, 5, 1, "box", 1);
  assert.deepEqual(reds(px), [0, 85, 85, 85, 0]);
});

test("gaussian blur spreads a point symmetrically and keeps the total light", () => {
  const values = new Array(41).fill(0);
  values[20] = 255;
  const px = row(values);
  applyBlur(px, 41, 1, "gaussian", 3);
  const r = reds(px);
  assert.equal(r[19], r[21]);
  assert.ok(r[20] > r[22] && r[22] > r[24]);
  const total = r.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total - 255) <= 8, `total ${total}`);
});

test("a box blur of radius r blurs less than a Gaussian with sigma r", () => {
  assert.ok(Math.abs(boxSigma(1) - Math.sqrt(8 / 12)) < 1e-9);
  assert.ok(boxSigma(10) < 10);
});
