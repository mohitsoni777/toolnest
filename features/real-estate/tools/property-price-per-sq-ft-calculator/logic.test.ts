import { test } from "node:test";
import assert from "node:assert/strict";
import { PriceSqftError, pricePerSqft, type PriceSqftInput } from "./logic";

const close = (a: number | null, b: number, tol = 0.01) => assert.ok(a !== null && Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: PriceSqftInput = { price: 8_500_000, area: 1_200, unit: "ft2", carpetArea: null, extras: 0, marketRate: null };

test("₹85 lakh for 1,200 sq ft", () => {
  const r = pricePerSqft(base);
  close(r.areaSqft, 1_200, 1e-9);
  close(r.perSqft, 7_083.33, 0.005);
  close(r.perSqm, 76_244.37, 0.01);
  close(r.perSqyd, 63_750, 1e-6);
  assert.equal(r.carpetSqft, null);
  assert.equal(r.allInPerSqft, null);
  assert.equal(r.marketDiffPct, null);
});

test("price per square meter matches the exact conversion", () => {
  const r = pricePerSqft({ ...base, price: 1_000_000, area: 100, unit: "m2" });
  close(r.areaSqft, 1_076.391, 0.001);
  close(r.perSqm, 10_000, 1e-6);
  close(r.perSqft, 929.0304, 1e-4);
});

test("other units convert before dividing", () => {
  const r = pricePerSqft({ ...base, price: 4_356_000, area: 1, unit: "acre" });
  close(r.areaSqft, 43_560, 1e-6);
  close(r.perSqft, 100, 1e-9);
  const guntha = r.perUnit.find((u) => u.id === "guntha");
  close(guntha?.area ?? null, 40, 1e-9);
  close(guntha?.pricePerUnit ?? null, 108_900, 1e-6);
});

test("carpet area, extras and market comparison", () => {
  const r = pricePerSqft({ ...base, carpetArea: 900, extras: 500_000, marketRate: 6_500 });
  close(r.perCarpetSqft, 9_444.44, 0.005);
  close(r.carpetSharePct, 75, 1e-9);
  close(r.allInPerSqft, 7_500, 1e-9);
  close(r.marketDiffPct, 8.9744, 1e-3);
  close(r.priceAtMarket, 7_800_000, 1e-6);
  close(r.marketDiff, 700_000, 1e-6);
});

test("a cheaper property shows a negative difference", () => {
  const r = pricePerSqft({ ...base, marketRate: 8_000 });
  assert.ok((r.marketDiffPct ?? 0) < 0);
  assert.ok((r.marketDiff ?? 0) < 0);
});

test("the unit table is consistent with the base rate", () => {
  const r = pricePerSqft(base);
  const sqft = r.perUnit.find((u) => u.id === "ft2");
  close(sqft?.pricePerUnit ?? null, r.perSqft, 1e-9);
  const yd = r.perUnit.find((u) => u.id === "yd2");
  close(yd?.pricePerUnit ?? null, r.perSqyd, 1e-6);
  assert.ok(r.perUnit.length >= 8);
});

test("invalid inputs raise a clear error", () => {
  assert.throws(() => pricePerSqft({ ...base, price: 0 }), PriceSqftError);
  assert.throws(() => pricePerSqft({ ...base, area: 0 }), PriceSqftError);
  assert.throws(() => pricePerSqft({ ...base, unit: "parsec" }), PriceSqftError);
});
