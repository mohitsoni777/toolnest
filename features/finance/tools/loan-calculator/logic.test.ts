import { test } from "node:test";
import assert from "node:assert/strict";
import { feeAmount, summarizeLoan } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("fees are a percentage or a flat amount", () => {
  assert.equal(feeAmount(25_000, 1, "pct"), 250);
  assert.equal(feeAmount(25_000, 300, "flat"), 300);
});

test("$25,000 at 8% for 5 years", () => {
  const s = summarizeLoan({ amount: 25_000, ratePct: 8, months: 60, fee: 0, extraMonthly: 0 });
  close(s.scheduled.payment, 506.91);
  close(s.interest, 5414.59);
  close(s.repaid, 30_414.59);
  close(s.cost, 5414.59);
  close(s.apr, 8, 0.001);
  assert.equal(s.monthsSaved, 0);
  assert.equal(s.interestSaved, 0);
});

test("an upfront fee raises the APR and the total cost", () => {
  const s = summarizeLoan({ amount: 25_000, ratePct: 8, months: 60, fee: 250, extraMonthly: 0 });
  close(s.cost, 5414.59 + 250);
  close(s.apr, 8.4267, 0.001);
});

test("extra payments save months and interest", () => {
  const s = summarizeLoan({ amount: 25_000, ratePct: 8, months: 60, fee: 0, extraMonthly: 100 });
  assert.equal(s.plan.rows.length, 49);
  assert.equal(s.monthsSaved, 11);
  close(s.interest, 4325.29);
  close(s.interestSaved, 5414.59 - 4325.29);
  close(s.repaid, 25_000 + 4325.29);
});
