import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeRental, irr, projectInvestment, type InvestInput } from "./invest";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test("IRR of simple cash flows", () => {
  close(irr([-100, 110]) ?? NaN, 10, 1e-6);
  close(irr([-1000, 0, 0, 1331]) ?? NaN, 10, 1e-6);
  close(irr([-1000, 300, 400, 500, 600]) ?? NaN, 24.8883, 1e-3);
});

test("IRR is undefined without both outflows and inflows", () => {
  assert.equal(irr([100, 200]), null);
  assert.equal(irr([-100, -50]), null);
  assert.equal(irr([-100]), null);
});

test("IRR can be negative when the sale loses money", () => {
  const r = irr([-1000, 0, 0, 800]);
  assert.ok(r !== null && r < 0);
});

const rental = { value: 7_500_000, monthlyRent: 25_000, vacancyPct: 5, annualExpenses: 30_000, managementPct: 0, purchaseCostPct: 5 };

test("rental yield, net yield and cap rate", () => {
  const r = analyzeRental(rental);
  assert.equal(r.annualRent, 300_000);
  assert.equal(r.vacancyLoss, 15_000);
  assert.equal(r.noi, 255_000);
  close(r.grossYieldPct, 4, 1e-9);
  close(r.capRatePct, 3.4, 1e-9);
  close(r.netYieldPct, 3.238095, 1e-5);
  close(r.grossRentMultiplier, 25, 1e-9);
  assert.equal(r.cashOnCashPct, null);
  assert.equal(r.dscr, null);
  assert.equal(r.loanAmount, 0);
  assert.equal(r.cashInvested, 7_875_000);
});

test("rental cash-on-cash with a loan", () => {
  const r = analyzeRental({ ...rental, loan: { downPaymentPct: 20, ratePct: 8.5, years: 20 } });
  close(r.loanAmount, 6_000_000, 1e-6);
  close(r.monthlyEmi, 52_069.39, 0.01);
  close(r.annualCashFlow, -369_832.73, 0.05);
  close(r.cashInvested, 1_875_000, 1e-6);
  close(r.cashOnCashPct ?? NaN, -19.7244, 1e-3);
  close(r.dscr ?? NaN, 0.4081, 1e-3);
  close(r.breakEvenOccupancyPct, 218.2776, 1e-3);
});

test("rental result never produces NaN for zero inputs", () => {
  const r = analyzeRental({ value: 0, monthlyRent: 0, vacancyPct: 0, annualExpenses: 0, managementPct: 0, purchaseCostPct: 0 });
  for (const v of Object.values(r)) assert.ok(v === null || Number.isFinite(v));
});

const base: InvestInput = {
  price: 100_000,
  closingCostPct: 0,
  upfrontCosts: 0,
  downPaymentPct: 100,
  loanRatePct: 0,
  loanYears: 0,
  monthlyRent: 1_000,
  rentGrowthPct: 0,
  vacancyPct: 0,
  managementPct: 0,
  annualExpenses: 2_000,
  expenseGrowthPct: 0,
  appreciationPct: 0,
  sellingCostPct: 0,
  holdYears: 5,
};

test("all-cash flat scenario behaves like a 10% bond", () => {
  const r = projectInvestment(base);
  assert.equal(r.cashInvested, 100_000);
  assert.equal(r.years.length, 5);
  assert.equal(r.totalCashFlow, 50_000);
  assert.equal(r.totalProfit, 50_000);
  close(r.roiPct, 50, 1e-9);
  close(r.annualRoiPct, 10, 1e-9);
  close(r.irrPct ?? NaN, 10, 1e-6);
  close(r.equityMultiple, 1.5, 1e-9);
  close(r.capRatePct, 10, 1e-9);
  close(r.grossYieldPct, 12, 1e-9);
  assert.equal(r.dscr, null);
  assert.equal(r.breakEvenYear, 1);
});

test("leveraged scenario with growth matches an independent calculation", () => {
  const r = projectInvestment({
    price: 200_000,
    closingCostPct: 3,
    upfrontCosts: 5_000,
    downPaymentPct: 25,
    loanRatePct: 6,
    loanYears: 30,
    monthlyRent: 1_500,
    rentGrowthPct: 3,
    vacancyPct: 5,
    managementPct: 8,
    annualExpenses: 4_000,
    expenseGrowthPct: 2,
    appreciationPct: 4,
    sellingCostPct: 5,
    holdYears: 5,
  });
  close(r.loanAmount, 150_000, 1e-6);
  close(r.cashInvested, 61_000, 1e-6);
  close(r.monthlyEmi, 899.33, 0.005);
  close(r.years[0].noi, 11_732, 1e-6);
  close(r.years[0].cashFlow, 940.09, 0.01);
  close(r.years[4].noi, 13_376.78, 0.01);
  close(r.exitValue, 243_330.58, 0.01);
  close(r.loanPayoff, 139_581.54, 0.01);
  close(r.netSaleProceeds, 91_582.52, 0.01);
  close(r.totalCashFlow, 8_747.62, 0.01);
  close(r.totalProfit, 39_330.13, 0.01);
  close(r.roiPct, 64.4756, 1e-3);
  close(r.irrPct ?? NaN, 10.811, 1e-3);
  close(r.capRatePct, 5.866, 1e-6);
  close(r.netYieldPct, 5.56019, 1e-4);
  close(r.cashOnCashPct, 1.54113, 1e-4);
  close(r.dscr ?? NaN, 1.08711, 1e-4);
  close(r.breakEvenSalePrice, 201_930.44, 0.05);
});

test("debt service stops when the loan is repaid inside the holding period", () => {
  const r = projectInvestment({ ...base, downPaymentPct: 50, loanRatePct: 6, loanYears: 2, holdYears: 4 });
  assert.ok(r.years[0].debtService > 0);
  assert.ok(r.years[1].debtService > 0);
  assert.equal(r.years[2].debtService, 0);
  close(r.years[1].loanBalance, 0, 1e-6);
  close(r.loanPayoff, 0, 1e-6);
});

test("a falling market produces a loss and no break-even year", () => {
  const r = projectInvestment({ ...base, appreciationPct: -10, monthlyRent: 0, annualExpenses: 0 });
  assert.ok(r.totalProfit < 0);
  assert.equal(r.breakEvenYear, null);
  assert.ok(r.irrPct === null || r.irrPct < 0);
});

test("zero price does not produce NaN", () => {
  const r = projectInvestment({ ...base, price: 0 });
  for (const v of [r.roiPct, r.annualRoiPct, r.equityMultiple, r.grossYieldPct, r.netYieldPct, r.capRatePct, r.cashOnCashPct]) {
    assert.ok(Number.isFinite(v));
  }
});
