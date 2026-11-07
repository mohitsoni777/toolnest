import { test } from "node:test";
import assert from "node:assert/strict";
import { profitBreakdown, runRoi, type RoiInput } from "./logic";

const close = (a: number | null, b: number, tol = 0.01) => assert.ok(a !== null && Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: RoiInput = {
  price: 300_000,
  closingPct: 3,
  renovation: 10_000,
  monthlyRent: 1_900,
  vacancyPct: 5,
  annualExpenses: 5_500,
  rentGrowthPct: 3,
  expenseGrowthPct: 3,
  holdYears: 5,
  appreciationPct: 4,
  sellingPct: 3,
  loan: null,
};

test("all-cash ROI over five years", () => {
  const r = runRoi(base);
  close(r.cashInvested, 319_000, 1e-9);
  // Year 1 rent 22,800 − 5% vacancy = 21,660; costs 5,500.
  close(r.years[0].collectedRent, 21_660, 1e-9);
  close(r.years[0].noi, 16_160, 1e-9);
  close(r.exitValue, 300_000 * 1.04 ** 5, 1e-6);
  close(r.sellingCosts, r.exitValue * 0.03, 1e-6);
  close(r.netSaleProceeds, r.exitValue * 0.97, 1e-6);
  const noi5 = r.years.reduce((s, y) => s + y.noi, 0);
  close(r.totalCashFlow, noi5, 1e-6);
  close(r.totalProfit, noi5 + r.exitValue * 0.97 - 319_000, 1e-6);
  close(r.roiPct, (r.totalProfit / 319_000) * 100, 1e-9);
  close(r.annualRoiPct, r.roiPct / 5, 1e-9);
  assert.ok(r.irrPct !== null && r.irrPct > 0);
});

test("the breakdown adds up to the net profit", () => {
  for (const loan of [null, { downPaymentPct: 25, ratePct: 6.5, years: 30 }]) {
    const r = runRoi({ ...base, loan });
    const sum = profitBreakdown(r).reduce((s, p) => s + p.value, 0);
    close(sum, r.totalProfit, 1e-6);
  }
  assert.equal(profitBreakdown(runRoi(base)).some((p) => p.label === "Loan payments"), false);
  assert.equal(profitBreakdown(runRoi({ ...base, loan: { downPaymentPct: 25, ratePct: 6.5, years: 30 } })).some((p) => p.label === "Loan payments"), true);
});

test("leverage raises ROI when the property return beats the loan rate", () => {
  const cash = runRoi(base);
  const loan = runRoi({ ...base, loan: { downPaymentPct: 25, ratePct: 4, years: 30 } });
  assert.ok(loan.roiPct > cash.roiPct);
  assert.ok(loan.cashInvested < cash.cashInvested);
});

test("a flip with no rent is profit from price growth only", () => {
  const r = runRoi({ ...base, monthlyRent: 0, annualExpenses: 0, renovation: 0, closingPct: 0, sellingPct: 0, holdYears: 2, appreciationPct: 10 });
  close(r.totalCashFlow, 0, 1e-9);
  close(r.totalProfit, 300_000 * 1.21 - 300_000, 1e-6);
  close(r.roiPct, 21, 1e-9);
  close(r.irrPct, 10, 1e-6);
});

test("a falling market can lose money", () => {
  const r = runRoi({ ...base, monthlyRent: 0, annualExpenses: 0, appreciationPct: -5 });
  assert.ok(r.totalProfit < 0);
  assert.ok(r.roiPct < 0);
  assert.equal(r.breakEvenYear, null);
  assert.ok(r.breakEvenSalePrice > r.exitValue);
});
