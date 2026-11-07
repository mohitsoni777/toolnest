import { test } from "node:test";
import assert from "node:assert/strict";
import { CONDITIONS, LOCATION_FACTORS, MAX_AGE_DEPRECIATION_PCT, ValueError, estimateValue, type ValueInput } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: ValueInput = {
  area: 1_200,
  unit: "ft2",
  ratePerSqft: 6_500,
  locationPct: 0,
  conditionPct: 0,
  ageYears: 0,
  depreciationPerYearPct: 1,
  otherPct: 0,
  addOns: 0,
  marginPct: 8,
};

test("area × rate with no adjustments", () => {
  const r = estimateValue(base);
  assert.equal(r.baseValue, 7_800_000);
  assert.equal(r.value, 7_800_000);
  assert.equal(r.adjustment, 0);
  assert.equal(r.netPct, 0);
  close(r.low, 7_176_000, 1e-6);
  close(r.high, 8_424_000, 1e-6);
  close(r.effectiveRate, 6_500, 1e-9);
});

test("every adjustment is a percent of the base value, added together", () => {
  const r = estimateValue({ ...base, locationPct: 10, conditionPct: -5, ageYears: 8, otherPct: 2, addOns: 200_000 });
  const byKey = Object.fromEntries(r.steps.map((s) => [s.key, s.amount]));
  close(byKey.location, 780_000, 1e-6);
  close(byKey.condition, -390_000, 1e-6);
  close(byKey.age, -624_000, 1e-6);
  close(byKey.other, 156_000, 1e-6);
  close(byKey.addons, 200_000, 1e-6);
  close(r.value, 7_922_000, 1e-6);
  close(r.netPct, (122_000 / 7_800_000) * 100, 1e-9);
  close(r.effectiveRate, 7_922_000 / 1_200, 1e-6);
});

test("age depreciation is capped", () => {
  const r = estimateValue({ ...base, ageYears: 80, depreciationPerYearPct: 2 });
  const age = r.steps.find((s) => s.key === "age");
  assert.equal(age?.pct, -MAX_AGE_DEPRECIATION_PCT);
  close(age?.amount ?? 0, -2_340_000, 1e-6);
});

test("other units are converted to square feet", () => {
  const r = estimateValue({ ...base, area: 100, unit: "m2" });
  close(r.areaSqft, 1_076.391, 0.001);
  close(r.baseValue, 1_076.391 * 6_500, 1);
  const yd = estimateValue({ ...base, area: 100, unit: "yd2" });
  close(yd.areaSqft, 900, 1e-9);
});

test("invalid inputs raise errors", () => {
  assert.throws(() => estimateValue({ ...base, area: 0 }), ValueError);
  assert.throws(() => estimateValue({ ...base, ratePerSqft: 0 }), ValueError);
  assert.throws(() => estimateValue({ ...base, unit: "x" }), ValueError);
  assert.throws(() => estimateValue({ ...base, locationPct: -150 }), ValueError);
});

test("preset tables are complete", () => {
  assert.equal(LOCATION_FACTORS.find((l) => l.value === "average")?.pct, 0);
  assert.equal(LOCATION_FACTORS.find((l) => l.value === "prime")?.pct, 20);
  assert.equal(CONDITIONS.find((c) => c.value === "renovation")?.pct, -12);
  assert.equal(new Set(LOCATION_FACTORS.map((l) => l.value)).size, LOCATION_FACTORS.length);
});
