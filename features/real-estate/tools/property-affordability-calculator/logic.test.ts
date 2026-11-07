import { test } from "node:test";
import assert from "node:assert/strict";
import { assessAffordability, maxPrice, type AffordabilityInput } from "./logic";
import { emiFactor } from "../../_shared/real-estate-p0-1/loan";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: AffordabilityInput = {
  income: 7_000,
  expenses: 2_800,
  debts: 400,
  savings: 80_000,
  annualRatePct: 6.5,
  months: 360,
  minDownPct: 10,
  closingCostPct: 3,
  runningCostPct: 1.2,
  limitPct: 40,
};

test("three comfort levels for a $7,000 income and $80,000 saved", () => {
  const [cons, bal, stretch] = assessAffordability(base);
  assert.deepEqual([cons.level, bal.level, stretch.level], ["conservative", "balanced", "stretch"]);
  assert.deepEqual([cons.sharePct, bal.sharePct, stretch.sharePct], [30, 40, 50]);
  close(cons.price, 293_683.9, 0.1);
  close(bal.price, 386_889.23, 0.1);
  close(stretch.price, 480_094.55, 0.1);
  close(bal.downPayment, 68_393.32, 0.1);
  close(bal.loan, 318_495.91, 0.1);
  close(bal.emi, 2_013.11, 0.01);
  close(bal.runningCosts, 386.89, 0.01);
  close(bal.monthlyTotal, 2_400, 0.01);
  close(bal.closingCosts, 11_606.68, 0.01);
  assert.equal(bal.limitedBy, "income");
  assert.ok(cons.price < bal.price && bal.price < stretch.price);
});

test("the housing payment never exceeds the cap and the cash used never exceeds savings", () => {
  for (const level of assessAffordability(base)) {
    assert.ok(level.monthlyTotal <= level.housingCap + 1e-6, level.label);
    assert.ok(level.downPayment + level.closingCosts <= base.savings + 1e-6, level.label);
    close(level.downPayment + level.loan, level.price, 1e-6);
  }
});

test("a small savings pot is the limit through the minimum down payment", () => {
  const [, bal] = assessAffordability({ ...base, savings: 20_000 });
  close(bal.price, 20_000 / 0.13, 0.01);
  assert.equal(bal.limitedBy, "savings");
  close(bal.downPct, 10, 1e-6);
  close(bal.downPayment + bal.closingCosts, 20_000, 1e-6);
});

test("no savings means nothing is affordable", () => {
  const levels = assessAffordability({ ...base, savings: 0 });
  for (const l of levels) {
    assert.equal(l.price, 0);
    assert.equal(l.loan, 0);
    assert.equal(l.emi, 0);
  }
});

test("high expenses make free cash the limit", () => {
  const [, bal] = assessAffordability({ ...base, expenses: 5_000 });
  assert.equal(bal.housingCap, 1_600);
  assert.equal(bal.limitedBy, "free cash");
  assert.ok(bal.price < 386_889);
});

test("debts reduce what you can afford", () => {
  const without = assessAffordability({ ...base, debts: 0 })[1].price;
  const withDebts = assessAffordability({ ...base, debts: 800 })[1].price;
  assert.ok(withDebts < without);
});

test("a cash purchase is possible when savings are large", () => {
  const f = emiFactor(6.5, 360);
  const r = maxPrice(500, 1_000_000, f, 0.03, 0.001, 0.1);
  // Running costs of 0.1% a month cap an all-cash purchase at 500 / 0.001.
  close(r.price, 500_000, 1e-6);
  const [, bal] = assessAffordability({ ...base, savings: 1_000_000, limitPct: 10 });
  assert.equal(bal.housingCap, 300);
  close(bal.price, 300_000, 1e-6);
  assert.equal(bal.loan, 0);
  assert.equal(bal.emi, 0);
  close(bal.downPayment, 300_000, 1e-6);
});

test("no income gives zero prices", () => {
  for (const l of assessAffordability({ ...base, income: 0 })) assert.equal(l.price, 0);
});

test("zero interest and zero costs still solve", () => {
  const [, bal] = assessAffordability({ ...base, annualRatePct: 0, closingCostPct: 0, runningCostPct: 0 });
  assert.ok(Number.isFinite(bal.price) && bal.price > 0);
  assert.ok(bal.monthlyTotal <= bal.housingCap + 1e-6);
});
