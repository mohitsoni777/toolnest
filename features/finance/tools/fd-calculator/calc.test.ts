import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fields } from "./calc";
import { assertClean, inputs, mainOutput, outputValue } from "../../_shared/finance-p0-1/test-utils";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const run = (o: Record<string, unknown> = {}) => compute(inputs(fields, o, "INR"));

test("default inputs: ₹1,00,000 at 7% for 5 years, quarterly", () => {
  const r = run();
  assertClean(r);
  assert.equal(mainOutput(r).label, "Maturity amount");
  close(outputValue(r, "Maturity amount"), 141_477.82);
  close(outputValue(r, "Total interest earned"), 41_477.82);
  close(outputValue(r, "Effective annual yield"), 7.1859, 0.001);
  assert.equal(r.table?.rows.length, 5);
  assert.equal(r.warning, undefined);
});

test("other compounding options", () => {
  close(outputValue(run({ compounding: "yearly" }), "Maturity amount"), 140_255.17);
  close(outputValue(run({ compounding: "monthly" }), "Maturity amount"), 141_762.53);
  close(outputValue(run({ compounding: "simple" }), "Maturity amount"), 135_000);
});

test("senior citizen extra rate", () => {
  const r = run({ senior: true, seniorExtra: 0.5 });
  assertClean(r);
  close(outputValue(r, "Maturity amount"), 100_000 * (1 + 0.075 / 4) ** 20);
});

test("tenure in days and months", () => {
  const d = run({ tenure: 90, tenureUnit: "days", start: "2026-10-05" });
  assertClean(d);
  close(outputValue(d, "Maturity amount"), 101_726.03);
  assert.equal(d.outputs?.find((o) => o.label === "Maturity date")?.value, "3 Jan 2027");
  assert.equal(d.table?.rows.length, 3);
  assert.equal(d.table?.rows[2][0], "90 days");
  const m = run({ tenure: 18, tenureUnit: "months" });
  assertClean(m);
  assert.equal(m.table?.rows.length, 2);
  assert.equal(m.table?.rows[1][0], "2 (partial)");
});

test("monthly payout", () => {
  const r = run({ payout: "monthly" });
  assertClean(r);
  assert.equal(mainOutput(r).label, "Monthly interest payout");
  close(outputValue(r, "Monthly interest payout"), 583.33);
  close(outputValue(r, "Total interest received"), 35_000);
  close(outputValue(r, "Total received"), 135_000);
  assert.equal(r.table?.columns[3], "Deposit");
});

test("tax on interest", () => {
  const r = run({ tax: 30 });
  assertClean(r);
  close(outputValue(r, "Tax on interest (estimate)"), 41_477.82 * 0.3);
  close(outputValue(r, "Maturity amount after tax"), 141_477.82 - 41_477.82 * 0.3);
  assert.equal(r.charts?.[0].type === "donut" && r.charts[0].data.length, 3);
});

test("period-by-period schedule", () => {
  const r = run({ detail: true });
  assertClean(r);
  assert.equal(r.table?.rows.length, 20);
  assert.equal(r.table?.rows[0][0], "3 months");
  assert.equal(r.table?.rows[19][0], "5 years");
});

test("TDS note depends on the interest amount", () => {
  assert.ok((run({ amount: 1_000_000 }).notes ?? []).some((n) => /above the/.test(n) && /TDS/.test(n)));
  assert.ok((run().notes ?? []).some((n) => /₹50,000/.test(n)));
  assert.ok(!(compute(inputs(fields, {}, "USD")).notes ?? []).some((n) => /TDS/.test(n)));
});

test("long tenures warn", () => {
  assert.match(run({ tenure: 12 }).warning ?? "", /10 years or less/);
});

test("invalid input gives a message", () => {
  assert.match(run({ amount: 0 }).error ?? "", /deposit amount/i);
  assert.match(run({ rate: -1 }).error ?? "", /negative/i);
  assert.match(run({ rate: 120 }).error ?? "", /100%/);
  assert.match(run({ tenure: 0 }).error ?? "", /tenure/i);
  assert.match(run({ tenure: 60 }).error ?? "", /50 years/);
  assert.match(run({ tax: 120 }).error ?? "", /tax rate/i);
});

test("edge cases stay clean", () => {
  for (const o of [{ rate: 0 }, { tenure: 1, tenureUnit: "days" }, { amount: 1e12, rate: 100, tenure: 50 }, { payout: "yearly", tenure: 2.5 }, { senior: true, seniorExtra: 5, rate: 100 }, { start: "" }]) {
    assertClean(run(o), JSON.stringify(o));
  }
});
