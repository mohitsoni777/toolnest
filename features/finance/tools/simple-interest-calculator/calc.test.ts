import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fields } from "./calc";
import { assertClean, inputs, mainOutput, outputValue } from "../../_shared/finance-p0-1/test-utils";

const close = (a: number, b: number, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("default inputs give $1,800 interest on $10,000 at 6% for 3 years", () => {
  const r = compute(inputs(fields));
  assertClean(r);
  assert.equal(mainOutput(r).label, "Interest earned");
  close(outputValue(r, "Interest earned"), 1800);
  close(outputValue(r, "Total amount"), 11_800);
  close(outputValue(r, "Interest per month"), 50);
  assert.equal(r.table?.rows.length, 3);
});

test("rate per month and time in months", () => {
  const r = compute(inputs(fields, { principal: 50_000, rate: 1.5, rateUnit: "month", time: 8, timeUnit: "months" }, "INR"));
  assertClean(r);
  close(outputValue(r, "Interest earned"), 6000);
  close(outputValue(r, "Total amount"), 56_000);
});

test("time in days", () => {
  const r = compute(inputs(fields, { principal: 2000, rate: 5, time: 90, timeUnit: "days" }));
  assertClean(r);
  close(outputValue(r, "Interest earned"), 24.66);
});

test("solving for principal, rate and time", () => {
  const p = compute(inputs(fields, { solve: "principal", interest: 1800, rate: 6, time: 3 }));
  assertClean(p);
  close(outputValue(p, "Principal amount"), 10_000);
  const rate = compute(inputs(fields, { solve: "rate", principal: 10_000, interest: 1800, time: 3 }));
  assertClean(rate);
  close(outputValue(rate, "Interest rate"), 6);
  close(outputValue(rate, "Rate per month"), 0.5);
  const t = compute(inputs(fields, { solve: "time", principal: 10_000, interest: 1800, rate: 6 }));
  assertClean(t);
  assert.equal(mainOutput(t).value, "3 years");
  close(outputValue(t, "In months"), 36);
});

test("invalid input gives a message, not NaN", () => {
  assert.match(compute(inputs(fields, { principal: 0 })).error ?? "", /principal/i);
  assert.match(compute(inputs(fields, { time: 0 })).error ?? "", /time/i);
  assert.match(compute(inputs(fields, { rate: -1 })).error ?? "", /negative/i);
  assert.match(compute(inputs(fields, { solve: "time", rate: 0 })).error ?? "", /rate/i);
  assert.match(compute(inputs(fields, { solve: "principal", interest: 0 })).error ?? "", /interest/i);
  assert.match(compute(inputs(fields, { time: 5000 })).error ?? "", /1,000/);
});

test("zero rate, tiny and huge values stay clean", () => {
  for (const o of [{ rate: 0 }, { principal: 0.01, time: 1, timeUnit: "days" }, { principal: 1e12, rate: 99, time: 900 }, { time: 1, timeUnit: "days" }, { time: 2.5 }]) {
    const r = compute(inputs(fields, o));
    assertClean(r, JSON.stringify(o));
  }
});

test("long periods use yearly rows and flag the comparison with compounding", () => {
  const r = compute(inputs(fields, { time: 10 }));
  assert.equal(r.table?.rows.length, 10);
  assert.ok((r.notes ?? []).some((n) => /yearly compounding/.test(n)));
});
