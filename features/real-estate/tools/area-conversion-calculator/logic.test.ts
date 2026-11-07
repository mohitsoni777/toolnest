import { test } from "node:test";
import assert from "node:assert/strict";
import { AreaConversionError, convertAreaTable } from "./logic";

const close = (a: number | null, b: number, tol = 1e-6) => assert.ok(a !== null && Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test("1,000 sq ft in square meters", () => {
  const r = convertAreaTable(1_000, "ft2", "m2", null);
  close(r.result, 92.90304, 1e-9);
  close(r.factor, 0.09290304, 1e-12);
  close(r.sqft, 1_000, 1e-9);
  close(r.sqm, 92.90304, 1e-9);
  close(r.acres, 1_000 / 43_560, 1e-9);
  close(r.hectares, 0.009290304, 1e-12);
});

test("1 acre equals the usual figures", () => {
  const r = convertAreaTable(1, "acre", "ft2", null);
  close(r.result, 43_560, 1e-6);
  close(r.hectares, 0.40468564, 1e-8);
  const guntha = r.rows.find((x) => x.key === "guntha");
  close(guntha?.value ?? null, 40, 1e-9);
  const cent = r.rows.find((x) => x.key === "cent");
  close(cent?.value ?? null, 100, 1e-9);
});

test("1 hectare in acres and square meters", () => {
  const r = convertAreaTable(1, "ha", "acre", null);
  close(r.result, 2.4710538, 1e-6);
  close(r.sqm, 10_000, 1e-9);
});

test("bigha needs a size and uses it in both directions", () => {
  assert.throws(() => convertAreaTable(1, "bigha", "ft2", null), AreaConversionError);
  assert.throws(() => convertAreaTable(1, "ft2", "bigha", null), AreaConversionError);
  const a = convertAreaTable(2, "bigha", "acre", 27_225);
  close(a.result, 1.25, 1e-9);
  close(a.bigha, 2, 1e-12);
  const b = convertAreaTable(43_560, "ft2", "bigha", 27_225);
  close(b.result, 1.6, 1e-9);
});

test("the table lists every regional bigha and the user's own size", () => {
  const r = convertAreaTable(27_225, "ft2", "ft2", 27_225);
  const keys = r.rows.map((x) => x.key);
  for (const k of ["ft2", "m2", "yd2", "acre", "ha", "guntha", "cent", "ground", "kanal", "marla", "ankanam", "bigha-pucca", "bigha-gujarat", "bigha-assam", "bigha-nepal"]) {
    assert.ok(keys.includes(k), k);
  }
  assert.ok(!keys.includes("bigha-custom"));
  close(r.rows.find((x) => x.key === "bigha-pucca")?.value ?? null, 1, 1e-12);
  const custom = convertAreaTable(10_000, "ft2", "m2", 5_000);
  close(custom.rows.find((x) => x.key === "bigha-custom")?.value ?? null, 2, 1e-12);
  assert.equal(new Set(keys).size, keys.length);
});

test("zero is fine, negatives are not", () => {
  const z = convertAreaTable(0, "ft2", "m2", null);
  assert.equal(z.result, 0);
  assert.throws(() => convertAreaTable(-5, "ft2", "m2", null), AreaConversionError);
  assert.throws(() => convertAreaTable(5, "ft2", "nope", null), AreaConversionError);
});

test("sq yd and gaj are the same and 9 sq ft", () => {
  const r = convertAreaTable(200, "yd2", "ft2", null);
  close(r.result, 1_800, 1e-9);
  close(r.rows.find((x) => x.key === "yd2")?.sqftPerUnit ?? null, 9, 1e-9);
});
