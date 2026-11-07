import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fields } from "./calc";
import { assertClean, inputs, mainOutput, outputValue } from "../../_shared/finance-p0-1/test-utils";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const run = (o: Record<string, unknown> = {}) => compute(inputs(fields, o, "INR"));

test("default inputs: ₹5,000 a month at 12% for 10 years", () => {
  const r = run();
  assertClean(r);
  assert.equal(mainOutput(r).label, "Future value");
  close(outputValue(r, "Future value"), 1_161_695.38);
  close(outputValue(r, "Invested amount"), 600_000);
  close(outputValue(r, "Estimated returns"), 561_695.38);
  close(outputValue(r, "Value in today's money"), 648_684.63);
  assert.equal(r.table?.rows.length, 10);
  assert.deepEqual(r.table?.columns, ["Year", "Invested", "Returns", "Value"]);
});

test("step-up, lump sum and no inflation", () => {
  const r = run({ monthly: 10_000, time: 15, stepUp: 10, inflation: null });
  assertClean(r);
  close(outputValue(r, "Future value"), 8_683_849.43);
  assert.ok(!r.outputs?.some((o) => o.label === "Value in today's money"));
  assert.deepEqual(r.table?.columns, ["Year", "Monthly SIP", "Invested", "Returns", "Value"]);
  close(Number((r.table?.rows[1][1] as string).replace(/[^\d.]/g, "")), 11_000);
  const withLump = run({ monthly: 10_000, time: 15, lump: 100_000 });
  assertClean(withLump);
  close(outputValue(withLump, "Future value"), 5_645_340.19);
  assert.equal(withLump.charts?.[0].type === "donut" && withLump.charts[0].data.length, 3);
});

test("months and the monthly schedule", () => {
  const r = run({ time: 18, timeUnit: "months", monthlyTable: true });
  assertClean(r);
  assert.equal(r.table?.rows.length, 18);
  const chart = r.charts?.[1];
  assert.ok(chart && chart.type === "line" && chart.labels.length === 19);
});

test("a lump sum alone is allowed", () => {
  const r = run({ monthly: 0, lump: 100_000, time: 5 });
  assertClean(r);
  close(outputValue(r, "Future value"), 100_000 * (1 + 0.01) ** 60, 0.01);
});

test("zero return keeps the invested amount", () => {
  const r = run({ rate: 0 });
  assertClean(r);
  close(outputValue(r, "Future value"), 600_000);
  close(outputValue(r, "Estimated returns"), 0);
});

test("invalid input gives a message", () => {
  assert.match(run({ monthly: 0 }).error ?? "", /monthly investment/i);
  assert.match(run({ monthly: -1 }).error ?? "", /negative/i);
  assert.match(run({ rate: -1 }).error ?? "", /negative/i);
  assert.match(run({ rate: 101 }).error ?? "", /100%/);
  assert.match(run({ stepUp: 150 }).error ?? "", /step-up/i);
  assert.match(run({ inflation: 80 }).error ?? "", /inflation/i);
  assert.match(run({ time: 0 }).error ?? "", /one month/i);
  assert.match(run({ time: 101 }).error ?? "", /100 years/);
});

test("extreme values stay clean", () => {
  for (const o of [{ monthly: 1e9, rate: 100, time: 100 }, { monthly: 1, time: 1, timeUnit: "months" }, { stepUp: 100, time: 100 }, { inflation: 50, time: 100 }]) {
    assertClean(run(o), JSON.stringify(o));
  }
});
