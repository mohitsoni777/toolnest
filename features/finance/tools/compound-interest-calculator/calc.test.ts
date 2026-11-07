import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fields } from "./calc";
import { assertClean, inputs, mainOutput, outputValue } from "../../_shared/finance-p0-1/test-utils";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("default inputs: $10,000 at 7% for 10 years compounded annually", () => {
  const r = compute(inputs(fields));
  assertClean(r);
  assert.equal(mainOutput(r).label, "Future value");
  close(outputValue(r, "Future value"), 19_671.51);
  close(outputValue(r, "Total interest earned"), 9_671.51);
  close(outputValue(r, "Effective annual rate"), 7, 1e-9);
  assert.equal(r.table?.rows.length, 10);
  assert.equal(r.table?.columns.length, 3);
});

test("monthly compounding and deposits", () => {
  const r = compute(inputs(fields, { principal: 0, rate: 6, time: 20, compounding: "monthly", deposit: 500 }));
  assertClean(r);
  close(outputValue(r, "Future value"), 231_020.45);
  close(outputValue(r, "Total invested (principal + deposits)"), 120_000);
  assert.equal(r.table?.columns.length, 4);
});

test("duration in months and the monthly schedule", () => {
  const r = compute(inputs(fields, { time: 18, timeUnit: "months", monthly: true, compounding: "monthly", deposit: 100, every: "3", at: "start" }));
  assertClean(r);
  assert.equal(r.table?.rows.length, 18);
  const chart = r.charts?.find((c) => c.type === "line");
  assert.ok(chart && chart.type === "line");
  assert.equal(chart.labels[1], "M1");
  assert.equal(chart.labels.length, 19);
});

test("partial last year is labelled", () => {
  const r = compute(inputs(fields, { time: 30, timeUnit: "months" }));
  assertClean(r);
  assert.equal(r.table?.rows.length, 3);
  assert.equal(r.table?.rows[2][0], "3 (partial)");
});

test("continuous compounding", () => {
  const r = compute(inputs(fields, { compounding: "continuous" }));
  assertClean(r);
  close(outputValue(r, "Future value"), 20_137.53);
});

test("zero rate keeps the money and shows no doubling time", () => {
  const r = compute(inputs(fields, { rate: 0 }));
  assertClean(r);
  close(outputValue(r, "Future value"), 10_000);
  assert.ok(!r.outputs?.some((o) => o.label === "Time to double"));
});

test("invalid input gives a message", () => {
  assert.match(compute(inputs(fields, { principal: 0 })).error ?? "", /initial amount/i);
  assert.match(compute(inputs(fields, { rate: -2 })).error ?? "", /negative/i);
  assert.match(compute(inputs(fields, { rate: 150 })).error ?? "", /100%/);
  assert.match(compute(inputs(fields, { time: 0 })).error ?? "", /one month/i);
  assert.match(compute(inputs(fields, { time: 101 })).error ?? "", /100 years/);
  assert.match(compute(inputs(fields, { principal: -5 })).error ?? "", /negative/i);
});

test("extreme values stay clean", () => {
  for (const o of [{ principal: 1e9, rate: 100, time: 100, compounding: "daily" }, { principal: 0.01 }, { principal: 0, deposit: 1, time: 1, timeUnit: "months" }, { deposit: 1e7, every: "12", time: 100 }]) {
    assertClean(compute(inputs(fields, o)), JSON.stringify(o));
  }
});
