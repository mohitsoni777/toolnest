import { test } from "node:test";
import assert from "node:assert/strict";
import { compute, fields } from "./calc";
import { assertClean, inputs, mainOutput, outputValue } from "../../_shared/finance-p0-1/test-utils";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("default inputs: $25,000 at 8% for 5 years with a 1% fee", () => {
  const r = compute(inputs(fields));
  assertClean(r);
  assert.equal(mainOutput(r).label, "Monthly payment");
  close(outputValue(r, "Monthly payment"), 506.91);
  close(outputValue(r, "Total interest"), 5414.59);
  close(outputValue(r, "Total cost of borrowing"), 5414.59 + 250);
  close(outputValue(r, "APR including fee"), 8.4267, 0.001);
  assert.equal(r.table?.rows.length, 5);
});

test("a start date adds the last payment month and dated rows", () => {
  const r = compute(inputs(fields, { start: "2026-10-05", monthly: true }));
  assertClean(r);
  const last = r.outputs?.find((o) => o.label === "Last payment");
  assert.equal(last?.value, "Oct 2031");
  assert.equal(r.table?.columns[0], "Date");
  assert.equal(r.table?.rows[0][0], "Nov 2026");
  assert.equal(r.table?.rows.length, 60);
});

test("extra payments shorten the loan", () => {
  const r = compute(inputs(fields, { extra: 100, fee: 0 }));
  assertClean(r);
  close(outputValue(r, "Interest saved"), 5414.59 - 4325.29);
  assert.equal(r.outputs?.find((o) => o.label === "Loan length")?.value, "4 years 1 month");
  assert.ok(r.table?.columns.includes("Extra"));
  assert.ok(!r.outputs?.some((o) => o.label === "APR including fee"));
});

test("flat fee and months", () => {
  const r = compute(inputs(fields, { term: 18, termUnit: "months", fee: 300, feeUnit: "flat" }));
  assertClean(r);
  close(outputValue(r, "Total cost of borrowing"), outputValue(r, "Total interest") + 300);
  const chart = r.charts?.find((c) => c.type === "line");
  assert.ok(chart && chart.type === "line");
  assert.equal(chart.labels.length, 19);
});

test("zero interest splits the loan evenly", () => {
  const r = compute(inputs(fields, { rate: 0, fee: 0, amount: 12_000, term: 12, termUnit: "months" }));
  assertClean(r);
  close(outputValue(r, "Monthly payment"), 1000);
  close(outputValue(r, "Total interest"), 0);
});

test("invalid input gives a message", () => {
  assert.match(compute(inputs(fields, { amount: 0 })).error ?? "", /loan amount/i);
  assert.match(compute(inputs(fields, { rate: -1 })).error ?? "", /negative/i);
  assert.match(compute(inputs(fields, { rate: 120 })).error ?? "", /100%/);
  assert.match(compute(inputs(fields, { term: 0 })).error ?? "", /one month/i);
  assert.match(compute(inputs(fields, { term: 51 })).error ?? "", /50 years/);
  assert.match(compute(inputs(fields, { fee: 100 })).error ?? "", /smaller/i);
  assert.match(compute(inputs(fields, { extra: -5 })).error ?? "", /negative/i);
});

test("extreme values stay clean", () => {
  for (const o of [{ amount: 1e10, term: 50, rate: 100 }, { amount: 1, term: 1, termUnit: "months" }, { extra: 1e9 }, { extra: 0.01, rate: 0 }]) {
    assertClean(compute(inputs(fields, o)), JSON.stringify(o));
  }
});
