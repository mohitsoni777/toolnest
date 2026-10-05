import { test } from "node:test";
import assert from "node:assert/strict";
import { cropScale, isQuarterTurn, isSideways, normalizeAngle, outputDims, rotatedBox } from "./logic";

test("angles normalize to −180…180", () => {
  assert.equal(normalizeAngle(270), -90);
  assert.equal(normalizeAngle(-270), 90);
  assert.equal(normalizeAngle(540), 180);
  assert.equal(normalizeAngle(-180), 180);
  assert.equal(normalizeAngle(12.345), 12.35);
  assert.equal(normalizeAngle(Number.NaN), 0);
});

test("quarter turns are exact", () => {
  assert.equal(isQuarterTurn(-90), true);
  assert.equal(isQuarterTurn(450), true);
  assert.equal(isQuarterTurn(89.5), false);
  assert.equal(isSideways(-90), true);
  assert.equal(isSideways(180), false);
  assert.deepEqual(rotatedBox(4000, 3000, 90), { width: 3000, height: 4000 });
  assert.deepEqual(rotatedBox(4000, 3000, 180), { width: 4000, height: 3000 });
});

test("bounding box for arbitrary angles", () => {
  // 100×100 at 45° -> 141.42 -> 142.
  assert.deepEqual(rotatedBox(100, 100, 45), { width: 142, height: 142 });
  // 4000×3000 at 10°: 4000·cos10 + 3000·sin10 = 4460.1 -> 4461.
  assert.deepEqual(rotatedBox(4000, 3000, 10), { width: 4461, height: 3649 });
});

test("crop scale removes empty corners", () => {
  assert.equal(cropScale(4000, 3000, 0), 1);
  assert.ok(Math.abs(cropScale(4000, 3000, 90) - 1) < 1e-9, "a quarter turn needs no crop");
  // Straightening by 10° keeps about 82% of each side of a 4:3 photo.
  assert.ok(Math.abs(cropScale(4000, 3000, 10) - 0.8221) < 1e-3);
  assert.deepEqual(outputDims(4000, 3000, 10, "crop"), { width: 3288, height: 2466 });
  assert.deepEqual(outputDims(4000, 3000, -10, "crop"), { width: 3288, height: 2466 });
});

test("canvas modes", () => {
  assert.deepEqual(outputDims(4000, 3000, 90, "expand"), { width: 3000, height: 4000 });
  assert.deepEqual(outputDims(4000, 3000, 90, "crop"), { width: 3000, height: 4000 });
  assert.deepEqual(outputDims(4000, 3000, 90, "keep"), { width: 4000, height: 3000 });
  assert.deepEqual(outputDims(4000, 3000, 30, "keep"), { width: 4000, height: 3000 });
});
