import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeEmiPro, type EmiProInput } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: EmiProInput = {
  principal: 5_000_000,
  annualRatePct: 8.5,
  months: 240,
  lumpSum: 0,
  lumpMonth: 12,
  yearlyPrepay: 0,
  extraMonthly: 0,
  prepayMode: "tenure",
  stepUpPct: 0,
  processingFeePct: 0,
  otherCharges: 0,
};

test("plain loan: ₹50 lakh at 8.5% for 20 years", () => {
  const a = analyzeEmiPro(base);
  close(a.emi, 43_391.16, 0.005);
  close(a.plan.totalInterest, 5_413_878.8, 0.05);
  close(a.plan.totalPaid, 10_413_878.8, 0.05);
  assert.equal(a.hasPlan, false);
  assert.equal(a.interestSaved, 0);
  assert.equal(a.fees, 0);
  close(a.effectiveRatePct ?? NaN, 8.5, 1e-9);
});

test("a one-time prepayment of ₹5 lakh after year 1 cuts the loan by 4 years", () => {
  const a = analyzeEmiPro({ ...base, lumpSum: 500_000, lumpMonth: 12 });
  assert.equal(a.plan.months, 192);
  assert.equal(a.monthsSaved, 48);
  close(a.plan.totalInterest, 3_810_188.07, 0.1);
  close(a.interestSaved, 1_603_690.73, 0.1);
});

test("a yearly prepayment of ₹1 lakh closes the loan in 14 years", () => {
  const a = analyzeEmiPro({ ...base, yearlyPrepay: 100_000 });
  assert.equal(a.plan.months, 168);
  close(a.plan.totalInterest, 3_558_489.47, 0.1);
});

test("a 5% step-up closes the loan in 12 years 3 months", () => {
  const a = analyzeEmiPro({ ...base, stepUpPct: 5 });
  assert.equal(a.plan.months, 147);
  close(a.plan.totalInterest, 3_462_166.56, 0.1);
  close(a.highestEmi, 43_391.1617 * 1.05 ** 12, 0.05);
});

test("reduce-EMI mode keeps the tenure", () => {
  const a = analyzeEmiPro({ ...base, lumpSum: 500_000, lumpMonth: 12, prepayMode: "emi" });
  assert.equal(a.plan.months, 240);
  assert.ok(a.plan.rows[12].installment < a.plan.rows[11].installment);
  assert.ok(a.interestSaved > 0);
});

test("processing fee raises the effective rate", () => {
  const a = analyzeEmiPro({ ...base, processingFeePct: 1, otherCharges: 0 });
  close(a.fees, 50_000, 1e-9);
  close(a.costOfBorrowing, a.plan.totalInterest + 50_000, 1e-6);
  close(a.effectiveRatePct ?? NaN, 8.6382, 0.0005);
});
