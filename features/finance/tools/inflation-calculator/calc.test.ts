import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fields } from "./calc";
import { assertClean, inputs, mainOutput, outputValue } from "../../_shared/finance-p0-1/test-utils";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const run = (o: Record<string, unknown> = {}) => compute(inputs(fields, o));

test("default inputs: $10,000 at 3% for 10 years", () => {
  const r = run();
  assertClean(r);
  assert.equal(mainOutput(r).label, "Future cost");
  close(outputValue(r, "Future cost"), 13_439.16);
  close(outputValue(r, "Price increase"), 3439.16);
  close(outputValue(r, "Buying power of today's amount"), 7440.94);
  close(outputValue(r, "Loss of purchasing power"), 25.5906, 0.001);
  assert.equal(r.table?.rows.length, 11);
  assert.equal(r.table?.rows[0][0], "0 (start)");
  assert.equal(r.outputs?.find((o) => o.label === "Prices double in")?.value, "23.4 years");
});

test("real return after inflation", () => {
  const r = run({ ret: 7 });
  assertClean(r);
  close(outputValue(r, "Real return after inflation"), 3.8835, 0.001);
  assert.ok((r.notes ?? []).some((n) => /worth/.test(n)));
});

test("purchasing power mode", () => {
  const r = run({ mode: "power", later: 10_000 });
  assertClean(r);
  assert.equal(mainOutput(r).label, "Worth in today's money");
  close(outputValue(r, "Worth in today's money"), 7440.94);
  close(outputValue(r, "Purchasing power lost"), 2559.06);
  close(outputValue(r, "Needed then to match it today"), 13_439.16);
});

test("inflation rate mode", () => {
  const r = run({ mode: "rate", start: 100, end: 160 });
  assertClean(r);
  close(outputValue(r, "Average yearly inflation"), 4.8122, 0.001);
  close(outputValue(r, "Total price change"), 60);
  assert.equal(r.outputs?.find((o) => o.label === "Prices multiplied by")?.value, "1.6×");
  assert.equal(r.table?.rows.length, 11);
  close(Number(String(r.table?.rows[10][1]).replace(/,/g, "")), 160, 0.01);
});

test("months and partial years", () => {
  const r = run({ time: 30, timeUnit: "months" });
  assertClean(r);
  assert.equal(r.table?.rows.length, 4);
  assert.equal(r.table?.rows[3][0], "2.5");
});

test("deflation is explained", () => {
  const r = run({ rate: -2 });
  assertClean(r);
  assert.ok((r.notes ?? []).some((n) => /deflation/.test(n)));
  assert.ok(outputValue(r, "Future cost") < 10_000);
});

test("invalid input gives a message", () => {
  assert.match(run({ time: 0 }).error ?? "", /time period/i);
  assert.match(run({ time: 500 }).error ?? "", /200 years/);
  assert.match(run({ now: 0 }).error ?? "", /amount/i);
  assert.match(run({ rate: 150 }).error ?? "", /between/i);
  assert.match(run({ mode: "power", later: 0 }).error ?? "", /future amount/i);
  assert.match(run({ mode: "rate", start: 0 }).error ?? "", /prices/i);
});

test("extreme values stay clean", () => {
  for (const o of [{ rate: 100, time: 200 }, { rate: 0 }, { now: 1e12 }, { mode: "rate", start: 1, end: 1e12, time: 1 }, { mode: "rate", start: 100, end: 100 }, { time: 1, timeUnit: "months" }, { mode: "power", rate: -50, time: 200 }]) {
    assertClean(run(o), JSON.stringify(o));
  }
});
