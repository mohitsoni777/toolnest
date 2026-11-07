import { test } from "node:test";
import assert from "node:assert/strict";
import { CM_PER_INCH, KG_PER_POUND, cmToFeetInches, heightLabel, readBody, weightLabel, type BodyEntry, type BodyLimits } from "./body";

const limits: BodyLimits = { minHeightCm: 50, maxHeightCm: 275, minWeightKg: 2, maxWeightKg: 650 };
const metric = (heightCm: number | null, weightKg: number | null): BodyEntry => ({ system: "metric", heightCm, heightFt: null, heightIn: null, weightKg, weightLb: null });
const us = (heightFt: number | null, heightIn: number | null, weightLb: number | null): BodyEntry => ({ system: "us", heightCm: null, heightFt, heightIn, weightKg: null, weightLb });

test("unit definitions are exact", () => {
  // The inch is defined as exactly 2.54 cm and the pound as exactly 0.45359237 kg (international yard and pound agreement, 1959).
  assert.equal(CM_PER_INCH, 2.54);
  assert.equal(KG_PER_POUND, 0.45359237);
});

test("metric entries pass through unchanged", () => {
  assert.deepEqual(readBody(metric(175, 70), limits), { heightCm: 175, weightKg: 70 });
});

test("US entries convert feet, inches and pounds", () => {
  // 5 ft 9 in = 69 in = 175.26 cm; 154 lb = 154 x 0.45359237 = 69.85322498 kg
  const m = readBody(us(5, 9, 154), limits);
  assert.ok(Math.abs(m.heightCm - 175.26) < 1e-9);
  assert.ok(Math.abs(m.weightKg - 69.85322498) < 1e-8);
  // 6 ft 0 in = 182.88 cm
  assert.ok(Math.abs(readBody(us(6, null, 180), limits).heightCm - 182.88) < 1e-9);
  // inches alone also work (70 in = 177.8 cm)
  assert.ok(Math.abs(readBody(us(null, 70, 180), limits).heightCm - 177.8) < 1e-9);
});

test("missing and impossible values give clear messages", () => {
  assert.throws(() => readBody(metric(null, 70), limits), /Enter your height/);
  assert.throws(() => readBody(metric(175, null), limits), /Enter your weight/);
  assert.throws(() => readBody(us(5, 9, null), limits), /Enter your weight/);
  assert.throws(() => readBody(metric(0, 70), limits), /height greater than zero/);
  assert.throws(() => readBody(metric(175, -3), limits), /weight greater than zero/);
  assert.throws(() => readBody(metric(300, 70), limits), /between 50 and 275 cm/);
  assert.throws(() => readBody(metric(175, 900), limits), /between 2 and 650 kg/);
  assert.throws(() => readBody(us(12, 0, 150), limits), /inches in total/);
  assert.throws(() => readBody(us(5, 9, 5000), limits), /lb/);
  assert.throws(() => readBody(us(-1, 0, 150), limits), /negative/);
});

test("centimeters to feet and inches", () => {
  assert.deepEqual(cmToFeetInches(175.26), { feet: 5, inches: 9 });
  assert.deepEqual(cmToFeetInches(182.88), { feet: 6, inches: 0 });
  assert.deepEqual(cmToFeetInches(152.4), { feet: 5, inches: 0 });
  assert.deepEqual(cmToFeetInches(182.85), { feet: 6, inches: 0 }); // 71.99 in rounds up to 6 ft 0 in, not 5 ft 12 in
});

test("display labels", () => {
  assert.equal(heightLabel(175, "metric"), "175 cm");
  assert.equal(heightLabel(175.26, "us"), "5 ft 9 in");
  assert.equal(weightLabel(70, "metric"), "70 kg");
  assert.equal(weightLabel(69.85322498, "us"), "154 lb");
});
