import { test } from "node:test";
import assert from "node:assert/strict";
import { cmToFtIn, fixedNumber, ftInToCm, heightText, kgToLb, lbToKg, kmToMi, miToKm, roundToStep, trimNumber, weightText } from "./units";

test("pound and kilogram conversions use exact factors", () => {
  assert.equal(lbToKg(1), 0.45359237);
  assert.ok(Math.abs(kgToLb(70) - 154.3236) < 0.001);
  assert.ok(Math.abs(kmToMi(miToKm(26.2)) - 26.2) < 1e-9);
});

test("feet and inches convert to centimeters", () => {
  assert.ok(Math.abs(ftInToCm(5, 7) - 170.18) < 1e-9);
  assert.ok(Math.abs(ftInToCm(6, 0) - 182.88) < 1e-9);
});

test("centimeters split into feet and inches with carry", () => {
  assert.deepEqual(cmToFtIn(170.18), { ft: 5, inch: 7 });
  assert.deepEqual(cmToFtIn(182.85), { ft: 6, inch: 0 });
  assert.deepEqual(cmToFtIn(170), { ft: 5, inch: 6.9 });
});

test("text helpers", () => {
  assert.equal(heightText(170.18, "imperial"), "5 ft 7 in");
  assert.equal(heightText(170, "metric"), "170 cm");
  assert.equal(weightText(70, "imperial"), "154.3 lb");
  assert.equal(weightText(70, "metric"), "70 kg");
  assert.equal(trimNumber(70.25, 1), "70.3");
  assert.equal(trimNumber(Number.NaN), "—");
});

test("fixedNumber keeps trailing zeros", () => {
  assert.equal(fixedNumber(72, 1), "72.0");
  assert.equal(fixedNumber(1234.5, 0), "1,235");
  assert.equal(fixedNumber(Number.POSITIVE_INFINITY), "—");
});

test("roundToStep snaps to plate sizes", () => {
  assert.equal(roundToStep(101.3, 2.5), 102.5);
  assert.equal(roundToStep(101.3, 0), 101.3);
});
