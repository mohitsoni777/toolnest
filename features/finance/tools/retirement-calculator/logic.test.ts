import { test } from "node:test";
import assert from "node:assert/strict";
import { corpusNeeded, drawdown, retirementPlan, withdrawalAt, yearRows, type RetirementInput } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

const base: RetirementInput = {
  currentAge: 30,
  retireAge: 60,
  planUntil: 85,
  monthlyExpense: 4000,
  otherIncome: 0,
  inflationPct: 3,
  returnBeforePct: 7,
  returnAfterPct: 5,
  currentSavings: 25_000,
  plannedMonthly: 0,
  stepUpPct: 0,
};

test("with no inflation and no returns the corpus is just the total spending", () => {
  close(corpusNeeded(1000, 0, 120, 240, 0), 240_000, 1e-6);
});

test("prices rise once a year during retirement", () => {
  close(withdrawalAt(1000, 10, 0, 0), 1000);
  close(withdrawalAt(1000, 10, 0, 11), 1000);
  close(withdrawalAt(1000, 10, 0, 12), 1100);
  close(withdrawalAt(1000, 10, 24, 0), 1000 * 1.1 ** 2);
});

test("a corpus of exactly the needed size lasts to the last month", () => {
  const needed = corpusNeeded(4000, 3, 360, 300, 5);
  close(needed, 2_254_667.27, 0.01);
  const d = drawdown(needed, 4000, 3, 360, 300, 5);
  assert.equal(d.lastsMonths, null);
  close(d.endBalance, 0, 0.01);
  assert.equal(d.balances.length, 301);
  const short = drawdown(needed * 0.9, 4000, 3, 360, 300, 5);
  assert.ok(short.lastsMonths !== null && short.lastsMonths < 300);
  assert.equal(short.endBalance, 0);
});

test("retiring at 60 with $4,000 a month of today's spending", () => {
  const r = retirementPlan(base);
  assert.equal(r.accMonths, 360);
  assert.equal(r.retMonths, 300);
  close(r.corpusNeeded, 2_254_667.27, 0.01);
  close(r.expenseAtRetirement, 9709.05, 0.01);
  close(r.savingsGrown, 202_912.44, 0.01);
  close(r.requiredMonthly, 1672.05, 0.01);
  close(r.corpusToday, 928_893.06, 0.01);
  close(r.withdrawalRatePct, 5.1674, 0.001);
  assert.equal(r.alreadyOnTrack, false);
  assert.equal(r.planned, null);
  // Following the required plan ends at (almost) zero at the end of the plan.
  close(r.required.balances[360], r.corpusNeeded, 0.01);
  close(r.required.balances[r.required.balances.length - 1], 0, 0.01);
  assert.equal(r.required.balances.length, 661);
  assert.equal(r.required.flows.length, 660);
});

test("your own monthly saving is projected and tested against the spending", () => {
  const r = retirementPlan({ ...base, plannedMonthly: 500 });
  assert.ok(r.planned);
  close(r.planned.projectedCorpus, 816_456.18, 0.01);
  close(r.planned.surplus, 816_456.18 - 2_254_667.27, 0.01);
  assert.equal(r.planned.lastsMonths, 91);
  const enough = retirementPlan({ ...base, plannedMonthly: 5000 });
  assert.equal(enough.planned?.lastsMonths, null);
  assert.ok((enough.planned?.endBalance ?? 0) > 0);
});

test("savings that already cover the goal need no new saving", () => {
  const r = retirementPlan({ ...base, currentSavings: 5_000_000 });
  assert.equal(r.alreadyOnTrack, true);
  assert.equal(r.requiredMonthly, 0);
  assert.ok(r.gap < 0);
});

test("other income lowers what must come from savings", () => {
  const r = retirementPlan({ ...base, otherIncome: 1000 });
  close(r.netMonthlyToday, 3000);
  close(r.corpusNeeded, 2_254_667.27 * 0.75, 0.01);
  const none = retirementPlan({ ...base, otherIncome: 9000 });
  assert.equal(none.corpusNeeded, 0);
  assert.equal(none.alreadyOnTrack, true);
});

test("a yearly step-up in saving lowers the first-year amount", () => {
  const flat = retirementPlan(base);
  const stepped = retirementPlan({ ...base, stepUpPct: 5 });
  assert.ok(stepped.requiredMonthly < flat.requiredMonthly);
  close(stepped.required.balances[360], stepped.corpusNeeded, 0.01);
});

test("year rows split saving and retired years", () => {
  const r = retirementPlan(base);
  const rows = yearRows(30, r.accMonths, r.required.balances, r.required.flows);
  assert.equal(rows.length, 55);
  assert.equal(rows[0].age, 31);
  assert.equal(rows[0].phase, "Saving");
  assert.equal(rows[29].phase, "Saving");
  assert.equal(rows[29].age, 60);
  assert.equal(rows[30].phase, "Retired");
  assert.ok(rows[0].flow > 0 && rows[30].flow < 0);
  close(rows[54].balance, 0, 0.01);
});
