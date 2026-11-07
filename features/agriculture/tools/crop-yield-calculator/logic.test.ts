import { test } from "node:test";
import assert from "node:assert/strict";
import { requireCrop } from "../../_shared/agriculture-p0-1/crops";
import { defaultLandContext } from "../../_shared/agriculture-p0-1/units";
import { bagsNeeded, harvest, isLocalYieldUnit, kgPerHaToUnit, moistureFactor, plausibility, scenarios, yieldToKgPerHa } from "./logic";

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const ctx = defaultLandContext();

test("yield units convert to kg per hectare", () => {
  near(yieldToKgPerHa(40, "q/ha", ctx), 4000);
  near(yieldToKgPerHa(4, "t/ha", ctx), 4000);
  near(yieldToKgPerHa(16, "q/acre", ctx), 3953.6859504, 1e-7);
  // Uttar Pradesh bigha: an acre is 1.6 bigha, so 1,000 kg per bigha is 1,600 kg per acre
  near(yieldToKgPerHa(1000, "kg/bigha", ctx), 1600 / 0.40468564224, 1e-9);
  near(yieldToKgPerHa(101.17141056, "kg/guntha", ctx), 10_000, 1e-9);
  near(kgPerHaToUnit(4000, "q/ha", ctx), 40);
  near(kgPerHaToUnit(yieldToKgPerHa(12.5, "q/acre", ctx), "q/acre", ctx), 12.5);
  assert.equal(isLocalYieldUnit("q/bigha"), true);
  assert.equal(isLocalYieldUnit("q/ha"), false);
});

test("moisture adjustment follows dry-matter weight", () => {
  near(moistureFactor(20, 14), 80 / 86);
  assert.equal(moistureFactor(null, 14), 1);
  assert.equal(moistureFactor(14, null), 1);
  assert.throws(() => moistureFactor(100, 14));
  assert.throws(() => moistureFactor(10, -1));
});

test("harvest totals with loss and moisture", () => {
  const plain = harvest({ areaHa: 2, yieldKgHa: 4000, lossPct: 5, moistureNow: null, moistureStd: null });
  assert.equal(plain.grossKg, 8000);
  assert.equal(plain.lossKg, 400);
  assert.equal(plain.netKg, 7600);
  const wet = harvest({ areaHa: 1, yieldKgHa: 5000, lossPct: 0, moistureNow: 20, moistureStd: 14 });
  near(wet.netKg, 5000 * (80 / 86));
  assert.throws(() => harvest({ areaHa: 1, yieldKgHa: 1, lossPct: 100, moistureNow: null, moistureStd: null }));
});

test("bags are rounded up", () => {
  assert.equal(bagsNeeded(7600, 50), 152);
  assert.equal(bagsNeeded(7601, 50), 153);
  assert.equal(bagsNeeded(100, 0), 0);
});

test("scenarios and plausibility use the crop's range", () => {
  const wheat = requireCrop("wheat");
  const s = scenarios(wheat);
  assert.deepEqual(s.map((x) => x.label), ["Low", "Typical", "Good management"]);
  assert.deepEqual(s.map((x) => x.qPerHa), [25, 35, 55]);
  assert.equal(plausibility(40, wheat), "ok");
  assert.equal(plausibility(400, wheat), "very-high");
  assert.equal(plausibility(4, wheat), "very-low");
});
