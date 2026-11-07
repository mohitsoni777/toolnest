import { test } from "node:test";
import assert from "node:assert/strict";
import { COST_HEADS, ConstructionError, estimateConstruction, type ConstructionInput } from "./logic";

const close = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: ConstructionInput = { area: 1_500, unit: "ft2", ratePerSqft: 2_000, designFeePct: 3, siteWorks: 0, contingencyPct: 5 };

test("the default cost split adds up to 100", () => {
  assert.equal(COST_HEADS.reduce((s, h) => s + h.defaultPct, 0), 100);
  assert.equal(new Set(COST_HEADS.map((h) => h.id)).size, COST_HEADS.length);
});

test("1,500 sq ft at ₹2,000 per sq ft", () => {
  const r = estimateConstruction(base);
  assert.equal(r.baseCost, 3_000_000);
  assert.equal(r.designFee, 90_000);
  assert.equal(r.contingency, 154_500);
  assert.equal(r.total, 3_244_500);
  close(r.allInPerSqft, 2_163);
  assert.equal(r.splitTotalPct, 100);
});

test("every head amount comes from the base cost and they add up", () => {
  const r = estimateConstruction(base);
  close(r.heads.reduce((s, h) => s + h.amount, 0), r.baseCost);
  close(r.heads.find((h) => h.id === "cement")?.amount ?? NaN, 360_000);
  close(r.heads.find((h) => h.id === "steel")?.amount ?? NaN, 450_000);
  close(r.heads.find((h) => h.id === "labour")?.amount ?? NaN, 840_000);
  close(r.materials + r.labour + r.overhead, r.baseCost);
  close(r.materials, 1_980_000);
  close(r.labour, 840_000);
  close(r.overhead, 180_000);
  close(r.heads.reduce((s, h) => s + h.perSqft, 0), 2_000);
});

test("a split that does not add to 100 is scaled", () => {
  const r = estimateConstruction({ ...base, split: { cement: 24 } });
  // The shares are now 112 in total, so cement is 24 / 112 of the base cost.
  close(r.splitTotalPct, 112);
  close(r.heads.find((h) => h.id === "cement")?.pct ?? NaN, (24 / 112) * 100);
  close(r.heads.reduce((s, h) => s + h.amount, 0), r.baseCost);
});

test("site works enter the contingency base", () => {
  const r = estimateConstruction({ ...base, siteWorks: 200_000 });
  close(r.contingency, (3_000_000 + 90_000 + 200_000) * 0.05);
  close(r.total, 3_000_000 + 90_000 + 200_000 + r.contingency);
});

test("other area units are converted", () => {
  const r = estimateConstruction({ ...base, area: 100, unit: "m2" });
  close(r.areaSqft, 1_076.391, 0.001);
  close(r.baseCost, 1_076.391 * 2_000, 1);
});

test("invalid inputs raise clear errors", () => {
  assert.throws(() => estimateConstruction({ ...base, area: 0 }), ConstructionError);
  assert.throws(() => estimateConstruction({ ...base, ratePerSqft: 0 }), ConstructionError);
  assert.throws(() => estimateConstruction({ ...base, unit: "x" }), ConstructionError);
  const zero = Object.fromEntries(COST_HEADS.map((h) => [h.id, 0]));
  assert.throws(() => estimateConstruction({ ...base, split: zero }), ConstructionError);
});
