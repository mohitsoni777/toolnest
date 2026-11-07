import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fields } from "./calc";
import { assertClean, inputs, mainOutput, outputValue } from "../../_shared/finance-p0-1/test-utils";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const run = (o: Record<string, unknown> = {}) => compute(inputs(fields, o, "INR"));

test("default inputs: ₹50 lakh home, 20% down, 8.5% for 20 years", () => {
  const r = run();
  assertClean(r);
  assert.equal(mainOutput(r).label, "Monthly EMI");
  close(outputValue(r, "Monthly EMI"), 34_712.93);
  close(outputValue(r, "Loan amount"), 4_000_000);
  close(outputValue(r, "Total interest"), 4_331_103.04, 0.1);
  close(outputValue(r, "Total payable to the lender"), 8_331_103.04, 0.1);
  close(outputValue(r, "Upfront cash needed"), 1_000_000);
  close(outputValue(r, "Total cost of the home"), 9_331_103.04, 0.1);
  assert.equal(r.table?.rows.length, 20);
  assert.equal(r.warning, undefined);
});

test("down payment as an amount and costs", () => {
  const r = run({ down: 1_500_000, downUnit: "amt", processing: 0.5, stamp: 5, other: 100_000 });
  assertClean(r);
  close(outputValue(r, "Loan amount"), 3_500_000);
  close(outputValue(r, "Upfront cash needed"), 1_500_000 + 17_500 + 250_000 + 100_000);
});

test("prepayments add their outputs and an Extra column", () => {
  const r = run({ extra: 5000, lump: 100_000, start: "2026-10-05" });
  assertClean(r);
  assert.equal(r.outputs?.find((o) => o.label === "Loan length with prepayments")?.value, "10 years 10 months");
  assert.ok(outputValue(r, "Interest saved") > 2_000_000);
  assert.ok(r.table?.columns.includes("Extra"));
  assert.equal(r.outputs?.find((o) => o.label === "Last EMI")?.value, "Aug 2037");
});

test("running costs and affordability", () => {
  const r = run({ taxIns: 24_000, maint: 3000, income: 60_000 });
  assertClean(r);
  close(outputValue(r, "Monthly outgo with running costs"), 34_712.93 + 5000);
  close(outputValue(r, "EMI as a share of income"), (34_712.93 / 60_000) * 100, 0.001);
  assert.match(r.warning ?? "", /58%|57%/);
});

test("loan-to-value warnings", () => {
  assert.match(run({ down: 15 }).warning ?? "", /RBI limits housing-loan LTV to 80%/);
  assert.match(run({ down: 5 }).warning ?? "", /75–90%/);
  assert.equal(run({ down: 25 }).warning, undefined);
  // The RBI wording only appears for INR.
  assert.equal(compute(inputs(fields, { down: 15 }, "USD")).warning, undefined);
});

test("invalid input gives a message", () => {
  assert.match(run({ value: 0 }).error ?? "", /property value/i);
  assert.match(run({ down: -1 }).error ?? "", /negative/i);
  assert.match(run({ down: 100 }).error ?? "", /100%/);
  assert.match(run({ down: 6_000_000, downUnit: "amt" }).error ?? "", /less than/i);
  assert.match(run({ rate: -1 }).error ?? "", /negative/i);
  assert.match(run({ tenure: 0 }).error ?? "", /one month/i);
  assert.match(run({ tenure: 60 }).error ?? "", /50 years/);
  assert.match(run({ income: -1 }).error ?? "", /negative/i);
});

test("edge cases stay clean", () => {
  for (const o of [{ down: 0 }, { rate: 0 }, { tenure: 1, tenureUnit: "months" }, { value: 1e12, rate: 100 }, { extra: 1e9 }, { lump: 1e9 }, { down: 99.9 }]) {
    assertClean(run(o), JSON.stringify(o));
  }
});
