import { test } from "node:test";
import assert from "node:assert/strict";
import { checkOneRmInput, estimate1rm, formulaResults, percentOfMax, percentTable, repsAtFraction } from "./logic";

const close = (a: number, b: number, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

test("100 kg for 5 reps: Epley 116.7 and Brzycki 112.5", () => {
  close(estimate1rm(100, 5, "epley"), 116.667, 0.001);
  close(estimate1rm(100, 5, "brzycki"), 112.5, 0.001);
});

test("the other published formulas for 100 kg x 5", () => {
  const byId = Object.fromEntries(formulaResults(100, 5).map((r) => [r.id, r.value]));
  close(byId.lander, 113.709, 0.001);
  close(byId.lombardi, 117.462, 0.001);
  close(byId.mayhew, 119.011, 0.001);
  close(byId.oconner, 112.5, 0.001);
  close(byId.wathan, 116.583, 0.001);
});

test("the average uses all seven formulas", () => {
  assert.equal(formulaResults(100, 5).length, 7);
  close(estimate1rm(100, 5, "average"), 115.49, 0.01);
});

test("a single rep is the one-rep max itself", () => {
  for (const f of ["epley", "brzycki", "average"] as const) assert.equal(estimate1rm(140, 1, f), 140);
});

test("more reps at the same weight means a higher estimate", () => {
  assert.ok(estimate1rm(80, 10, "epley") > estimate1rm(80, 5, "epley"));
  assert.ok(estimate1rm(80, 10, "brzycki") > estimate1rm(80, 5, "brzycki"));
});

test("reps at a fraction of the max follow the inverse formulas", () => {
  close(repsAtFraction(0.8, "epley"), 7.5);
  close(repsAtFraction(0.8, "brzycki"), 8.2);
  close(repsAtFraction(0.75, "average"), 10);
  assert.equal(repsAtFraction(1, "epley"), 1);
});

test("the percentage table", () => {
  const rows = percentTable(100, "average", 2.5);
  assert.equal(rows.length, 11);
  assert.deepEqual(rows[0], { percent: 100, weight: 100, reps: 1, use: "Max strength (1-4 reps)" });
  assert.equal(rows[4].weight, 80);
  assert.equal(rows[4].reps, 8);
  assert.equal(rows[10].use, "Warm-ups and technique");
  // rounding to the nearest 2.5
  assert.equal(percentTable(101, "epley", 2.5)[1].weight, 95);
  // no rounding keeps the exact value
  close(percentTable(101, "epley", 0)[1].weight, 95.95);
});

test("percent of max and input checks", () => {
  close(percentOfMax(100, 116.667), 85.71, 0.01);
  assert.equal(checkOneRmInput(100, 5), null);
  assert.match(checkOneRmInput(0, 5) ?? "", /weight/);
  assert.match(checkOneRmInput(100, 0) ?? "", /repetitions/);
  assert.match(checkOneRmInput(100, 2.5) ?? "", /whole number/);
  assert.match(checkOneRmInput(100, 31) ?? "", /1 to 30/);
});
