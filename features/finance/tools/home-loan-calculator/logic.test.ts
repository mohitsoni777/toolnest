import { test } from "node:test";
import assert from "node:assert/strict";
import { downPaymentAmount, homeLoan, rbiLtvCapPct, type HomeLoanInput } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

const base: HomeLoanInput = {
  propertyValue: 5_000_000,
  downPayment: 1_000_000,
  ratePct: 8.5,
  months: 240,
  processingPct: 0,
  stampPct: 0,
  otherUpfront: 0,
  yearlyRunning: 0,
  monthlyRunning: 0,
  extraMonthly: 0,
  lumpYearly: 0,
  income: 0,
};

test("down payment as a percentage or an amount", () => {
  assert.equal(downPaymentAmount(5_000_000, 20, "pct"), 1_000_000);
  assert.equal(downPaymentAmount(5_000_000, 750_000, "amt"), 750_000);
});

test("₹50 lakh home with 20% down at 8.5% for 20 years", () => {
  const r = homeLoan(base);
  close(r.loan, 4_000_000);
  close(r.ltv, 80);
  close(r.emi, 34_712.93);
  close(r.interest, 4_331_103.04, 0.1);
  close(r.repaid, 8_331_103.04, 0.1);
  close(r.upfront, 1_000_000);
  close(r.totalCost, 5_000_000 + 4_331_103.04, 0.1);
  assert.equal(r.emiToIncomePct, null);
});

test("one-time and running costs", () => {
  const r = homeLoan({ ...base, processingPct: 0.5, stampPct: 6, otherUpfront: 50_000, yearlyRunning: 24_000, monthlyRunning: 3000, income: 150_000 });
  close(r.processingFee, 20_000);
  close(r.stampDuty, 300_000);
  close(r.upfront, 1_000_000 + 20_000 + 300_000 + 50_000);
  close(r.monthlyRunning, 5000);
  close(r.monthlyOutgo, 34_712.93 + 5000);
  close(r.emiToIncomePct ?? 0, (34_712.93 / 150_000) * 100, 0.001);
});

test("prepayments shorten the loan", () => {
  const monthly = homeLoan({ ...base, extraMonthly: 5000 });
  assert.equal(monthly.plan.rows.length, 178);
  close(monthly.interest, 3_032_148.55, 0.1);
  assert.equal(monthly.monthsSaved, 62);
  const lump = homeLoan({ ...base, lumpYearly: 100_000 });
  assert.equal(lump.plan.rows.length, 156);
  const both = homeLoan({ ...base, extraMonthly: 5000, lumpYearly: 100_000 });
  assert.equal(both.plan.rows.length, 130);
  close(both.interestSaved, 4_331_103.04 - 2_129_735.7, 0.1);
});

test("RBI loan-to-value ceilings by loan size", () => {
  assert.equal(rbiLtvCapPct(2_500_000), 90);
  assert.equal(rbiLtvCapPct(3_000_000), 90);
  assert.equal(rbiLtvCapPct(5_000_000), 80);
  assert.equal(rbiLtvCapPct(7_500_000), 80);
  assert.equal(rbiLtvCapPct(9_000_000), 75);
});
