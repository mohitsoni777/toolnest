import { test } from "node:test";
import assert from "node:assert/strict";
import { DownPaymentError, planDownPayment, splitPrice, type DownPaymentInput } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: DownPaymentInput = {
  price: 400_000,
  mode: "percent",
  downPct: 20,
  downAmount: 80_000,
  loanAmount: 320_000,
  closingCostPct: 3,
  otherUpfront: 0,
  annualRatePct: 6.5,
  months: 360,
  savings: 0,
  monthlySavings: 0,
  savingsReturnPct: 0,
};

test("20% down on a $400,000 home", () => {
  const r = planDownPayment(base);
  assert.equal(r.downPayment, 80_000);
  assert.equal(r.loan, 320_000);
  assert.equal(r.ltvPct, 80);
  assert.equal(r.closingCosts, 12_000);
  assert.equal(r.initialPayment, 92_000);
  close(r.emi, 2_022.62, 0.005);
  close(r.totalInterest, 408_142.36, 0.1);
  assert.equal(r.lowDownPayment, false);
  assert.equal(r.monthsToGoal, null);
});

test("each mode resolves to the same split", () => {
  const byAmount = splitPrice({ ...base, mode: "amount" });
  const byLoan = splitPrice({ ...base, mode: "loan" });
  assert.deepEqual(byAmount, { down: 80_000, loan: 320_000 });
  assert.deepEqual(byLoan, { down: 80_000, loan: 320_000 });
});

test("invalid splits are rejected with a message", () => {
  assert.throws(() => splitPrice({ ...base, mode: "amount", downAmount: 500_000 }), DownPaymentError);
  assert.throws(() => splitPrice({ ...base, mode: "loan", loanAmount: 500_000 }), DownPaymentError);
  assert.throws(() => splitPrice({ ...base, downPct: 120 }), DownPaymentError);
  assert.throws(() => splitPrice({ ...base, mode: "amount", downAmount: -1 }), DownPaymentError);
});

test("the options table has the standard steps and the user's own percent", () => {
  const r = planDownPayment(base);
  assert.deepEqual(r.options.map((o) => o.pct), [5, 10, 15, 20, 25, 30, 40, 50]);
  close(r.options[0].emi, 2_401.86, 0.005);
  close(r.options[7].emi, 1_264.14, 0.005);
  for (let i = 1; i < r.options.length; i++) assert.ok(r.options[i].totalInterest < r.options[i - 1].totalInterest);
  const odd = planDownPayment({ ...base, downPct: 12.5 });
  assert.deepEqual(odd.options.map((o) => o.pct), [5, 10, 12.5, 15, 20, 25, 30, 40, 50]);
});

test("a small down payment is flagged", () => {
  assert.equal(planDownPayment({ ...base, downPct: 5 }).lowDownPayment, true);
  assert.equal(planDownPayment({ ...base, downPct: 20 }).lowDownPayment, false);
});

test("savings plan", () => {
  const none = planDownPayment({ ...base, savings: 20_000, monthlySavings: 1_500 });
  assert.equal(none.shortfall, 72_000);
  assert.equal(none.monthsToGoal, 48);
  const growing = planDownPayment({ ...base, savings: 20_000, monthlySavings: 1_500, savingsReturnPct: 4 });
  assert.equal(growing.monthsToGoal, 43);
  const done = planDownPayment({ ...base, savings: 100_000 });
  assert.equal(done.shortfall, 0);
  assert.equal(done.monthsToGoal, 0);
});

test("a 100% down payment means no loan", () => {
  const r = planDownPayment({ ...base, downPct: 100 });
  assert.equal(r.loan, 0);
  assert.equal(r.emi, 0);
  assert.equal(r.totalInterest, 0);
});
