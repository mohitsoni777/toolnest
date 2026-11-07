import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fields } from "./calc";
import { assertClean, inputs, mainOutput, outputValue } from "../../_shared/finance-p0-1/test-utils";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const run = (o: Record<string, unknown> = {}) => compute(inputs(fields, { currentSavings: 25_000, ...o }));

test("default inputs: retire at 60 from age 30", () => {
  const r = run();
  assertClean(r);
  assert.equal(mainOutput(r).label, "Corpus needed at retirement");
  close(outputValue(r, "Corpus needed at retirement"), 2_254_667.27);
  close(outputValue(r, "Monthly savings needed"), 1672.05);
  close(outputValue(r, "Monthly expense at retirement"), 9709.05);
  close(outputValue(r, "Current savings at retirement"), 202_912.44);
  close(outputValue(r, "Starting withdrawal rate"), 5.1674, 0.001);
  assert.equal(r.table?.rows.length, 55);
  assert.equal(r.charts?.length, 2);
  assert.ok(r.warning === undefined);
});

test("your own plan is tested", () => {
  const r = run({ planned: 500 });
  assertClean(r);
  close(outputValue(r, "Projected corpus with your plan"), 816_456.18);
  assert.ok(r.outputs?.some((o) => o.label === "Shortfall against the corpus needed"));
  assert.equal(r.outputs?.find((o) => o.label === "How long your plan lasts")?.value, "Runs out at age 67 and 7 months");
  const enough = run({ planned: 5000 });
  assertClean(enough);
  assert.ok(enough.outputs?.some((o) => o.label === "Surplus over the corpus needed"));
  assert.equal(enough.outputs?.find((o) => o.label === "How long your plan lasts")?.value, "Lasts to age 85");
  const chart = enough.charts?.find((c) => c.type === "line");
  assert.ok(chart && chart.type === "line" && chart.series.length === 2);
});

test("savings that already cover the goal", () => {
  const r = run({ currentSavings: 5_000_000 });
  assertClean(r);
  close(outputValue(r, "Monthly savings needed"), 0);
  assert.equal(r.charts?.length, 1);
  assert.ok(!r.outputs?.some((o) => o.label === "Gap to close with new savings"));
});

test("other income that covers the spending needs no corpus", () => {
  const r = run({ otherIncome: 4000 });
  assertClean(r);
  close(outputValue(r, "Corpus needed at retirement"), 0);
});

test("a post-retirement return below inflation warns", () => {
  assert.match(run({ returnAfter: 2 }).warning ?? "", /lower than inflation/);
});

test("step-up lowers the first-year saving", () => {
  const flat = outputValue(run(), "Monthly savings needed");
  const stepped = outputValue(run({ stepUp: 5 }), "Monthly savings needed");
  assert.ok(stepped < flat);
});

test("invalid input gives a message", () => {
  assert.match(run({ currentAge: -1 }).error ?? "", /current age/i);
  assert.match(run({ retireAge: 30 }).error ?? "", /greater than your current age/i);
  assert.match(run({ retireAge: 101 }).error ?? "", /100 or less/);
  assert.match(run({ planUntil: 60 }).error ?? "", /past your retirement age/i);
  assert.match(run({ planUntil: 130 }).error ?? "", /120/);
  assert.match(run({ monthlyExpense: 0 }).error ?? "", /monthly expenses/i);
  assert.match(run({ inflation: 60 }).error ?? "", /inflation/i);
  assert.match(run({ returnBefore: 120 }).error ?? "", /returns/i);
  assert.match(run({ currentSavings: -1 }).error ?? "", /negative/i);
  assert.match(run({ stepUp: 200 }).error ?? "", /yearly increase/i);
});

test("edge cases stay clean", () => {
  for (const o of [{ inflation: 0, returnAfter: 0, returnBefore: 0 }, { currentAge: 59.5, retireAge: 60 }, { currentAge: 18, retireAge: 100, planUntil: 120, inflation: 50 }, { monthlyExpense: 1e9 }, { planned: 1e9 }, { currentAge: 59, retireAge: 60, planUntil: 61 }]) {
    assertClean(run(o), JSON.stringify(o));
  }
});
