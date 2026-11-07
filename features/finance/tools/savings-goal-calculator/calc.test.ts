import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fields } from "./calc";
import { assertClean, inputs, mainOutput, outputValue } from "../../_shared/finance-p0-1/test-utils";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const run = (o: Record<string, unknown> = {}) => compute(inputs(fields, o));

test("default inputs: $20,000 in 3 years from $2,000 at 4%", () => {
  const r = run();
  assertClean(r);
  assert.equal(mainOutput(r).label, "Monthly savings needed");
  close(outputValue(r, "Monthly savings needed"), 464.77);
  close(outputValue(r, "Goal amount"), 20_000);
  close(outputValue(r, "Per week (about)"), 107.25);
  close(outputValue(r, "Total new deposits"), 464.765 * 36, 0.1);
  close(outputValue(r, "Interest earned"), 20_000 - 2000 - 464.765 * 36, 0.1);
  assert.equal(r.table?.rows.length, 3);
});

test("deposit at the start of the month", () => {
  close(outputValue(run({ atStart: true }), "Monthly savings needed"), 463.22);
});

test("inflation raises the goal", () => {
  const r = run({ inflation: 3 });
  assertClean(r);
  close(outputValue(r, "Goal amount"), 21_854.54);
  assert.ok(outputValue(r, "Monthly savings needed") > 464.77);
});

test("time to reach the goal", () => {
  const r = run({ solve: "time", deposit: 400 });
  assertClean(r);
  assert.equal(mainOutput(r).value, "3 years 6 months");
  close(outputValue(r, "Balance when you reach it"), 20_300.74);
  close(outputValue(r, "Total new deposits"), 400 * 42);
  assert.equal(r.table?.rows.length, 4);
});

test("goal already reached", () => {
  const r = run({ current: 25_000 });
  assertClean(r);
  close(outputValue(r, "Monthly savings needed"), 0);
  const t = run({ solve: "time", current: 25_000, deposit: 0 });
  assertClean(t);
  assert.equal(mainOutput(t).value, "Already reached");
});

test("the monthly schedule", () => {
  const r = run({ monthlyTable: true, time: 18, timeUnit: "months" });
  assertClean(r);
  assert.equal(r.table?.rows.length, 18);
});

test("zero interest splits the goal evenly", () => {
  const r = run({ rate: 0, current: 0, time: 20, timeUnit: "months" });
  assertClean(r);
  close(outputValue(r, "Monthly savings needed"), 1000);
});

test("a goal that cannot be reached gives a message", () => {
  assert.match(run({ solve: "time", deposit: 0.01, rate: 0, goal: 1e9 }).error ?? "", /100 years/);
});

test("invalid input gives a message", () => {
  assert.match(run({ goal: 0 }).error ?? "", /goal/i);
  assert.match(run({ current: -1 }).error ?? "", /negative/i);
  assert.match(run({ rate: -1 }).error ?? "", /interest rate/i);
  assert.match(run({ inflation: 80 }).error ?? "", /inflation/i);
  assert.match(run({ time: 0 }).error ?? "", /one month/i);
  assert.match(run({ time: 120 }).error ?? "", /100 years/);
  assert.match(run({ solve: "time", deposit: 0 }).error ?? "", /monthly deposit/i);
});

test("extreme values stay clean", () => {
  for (const o of [{ goal: 1e12, time: 100, rate: 100 }, { goal: 1, current: 0, time: 1, timeUnit: "months" }, { solve: "time", deposit: 1e9 }, { inflation: 50, time: 100 }, { solve: "time", inflation: 10, deposit: 50, goal: 1000, current: 0 }]) {
    assertClean(run(o), JSON.stringify(o));
  }
});
