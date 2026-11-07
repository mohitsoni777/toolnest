import { test } from "node:test";
import assert from "node:assert/strict";
import { compareFrequencies, compound, type CompoundInput } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

const base: CompoundInput = { principal: 10_000, ratePct: 7, months: 120, compounding: "annually", deposit: 0, depositEvery: 1, depositAt: "end" };

test("annual compounding matches P(1 + r)^t", () => {
  const r = compound(base);
  close(r.finalValue, 19_671.51);
  close(r.interest, 9_671.51);
  assert.equal(r.invested, 10_000);
  assert.equal(r.deposits, 0);
  close(r.principalGrown, r.finalValue);
});

test("monthly, daily and continuous compounding", () => {
  close(compound({ ...base, compounding: "monthly" }).finalValue, 20_096.61);
  close(compound({ ...base, compounding: "daily" }).finalValue, 20_136.18, 0.05);
  close(compound({ ...base, compounding: "continuous" }).finalValue, 20_137.53);
});

test("regular monthly deposits at the end of the month", () => {
  const r = compound({ principal: 0, ratePct: 6, months: 240, compounding: "monthly", deposit: 500, depositEvery: 1, depositAt: "end" });
  close(r.finalValue, 231_020.45);
  close(r.deposits, 120_000);
  close(r.interest, 231_020.45 - 120_000);
});

test("principal plus deposits", () => {
  const r = compound({ principal: 10_000, ratePct: 8, months: 180, compounding: "monthly", deposit: 200, depositEvery: 1, depositAt: "end" });
  close(r.finalValue, 102_276.86);
  close(r.invested, 10_000 + 200 * 180);
  close(r.principalGrown + (r.finalValue - r.principalGrown), r.finalValue);
});

test("yearly rows add up to the total", () => {
  const r = compound({ ...base, compounding: "monthly", deposit: 100, depositEvery: 3 });
  assert.equal(r.years.length, 10);
  close(r.years.reduce((s, y) => s + y.interest, 0), r.interest, 1e-6);
  close(r.years.reduce((s, y) => s + y.deposits, 0), r.deposits, 1e-6);
});

test("more frequent compounding never earns less", () => {
  const rows = compareFrequencies(base);
  assert.equal(rows.length, 7);
  for (let k = 1; k < rows.length; k++) assert.ok(rows[k].finalValue >= rows[k - 1].finalValue - 1e-9);
});
