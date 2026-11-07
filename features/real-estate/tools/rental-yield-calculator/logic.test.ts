import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeYield, incomeStatement, type YieldInput } from "./logic";

const close = (a: number | null, b: number, tol = 0.01) => assert.ok(a !== null && Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: YieldInput = {
  value: 7_500_000,
  monthlyRent: 25_000,
  vacancyPct: 5,
  managementPct: 0,
  taxInsurance: 10_000,
  maintenance: 20_000,
  purchaseCostPct: 5,
  loan: null,
};

test("gross yield is annual rent divided by value", () => {
  const r = analyzeYield(base);
  assert.equal(r.annualRent, 300_000);
  close(r.grossYieldPct, 4, 1e-9);
  close(r.grossRentMultiplier, 25, 1e-9);
});

test("net yield, cap rate and payback", () => {
  const r = analyzeYield(base);
  assert.equal(r.noi, 255_000);
  close(r.capRatePct, 3.4, 1e-9);
  close(r.netYieldPct, 3.238095, 1e-5);
  close(r.paybackYears, 7_875_000 / 255_000, 1e-9);
  assert.equal(r.cashOnCashPct, null);
  assert.equal(r.monthlyCashFlow, 255_000 / 12);
});

test("a management fee and zero vacancy", () => {
  const r = analyzeYield({ ...base, vacancyPct: 0, managementPct: 10 });
  assert.equal(r.collectedRent, 300_000);
  assert.equal(r.managementFee, 30_000);
  assert.equal(r.noi, 240_000);
});

test("financing adds cash-on-cash, DSCR and monthly cash flow", () => {
  const r = analyzeYield({ ...base, loan: { downPaymentPct: 20, ratePct: 8.5, years: 20 } });
  close(r.monthlyEmi, 52_069.39, 0.01);
  close(r.annualCashFlow, 255_000 - 52_069.394 * 12, 0.05);
  close(r.cashOnCashPct, -19.7244, 1e-3);
  close(r.dscr, 0.4081, 1e-3);
  close(r.monthlyCashFlow, r.annualCashFlow / 12, 1e-9);
});

test("an unprofitable property has no payback period", () => {
  const r = analyzeYield({ ...base, maintenance: 400_000 });
  assert.ok(r.noi < 0);
  assert.equal(r.paybackYears, null);
});

test("income statement lines add up", () => {
  const r = analyzeYield({ ...base, managementPct: 8, loan: { downPaymentPct: 50, ratePct: 7, years: 15 } });
  const lines = incomeStatement(r, true);
  const get = (label: string) => lines.find((l) => l.label === label)?.yearly ?? NaN;
  close(get("Potential rent") + get("Vacancy"), get("Rent collected"), 1e-6);
  close(get("Rent collected") + get("Management fee") + get("Property tax and insurance") + get("Maintenance and repairs"), get("Net operating income (NOI)"), 1e-6);
  close(get("Net operating income (NOI)") + get("Loan payments"), get("Cash flow after loan"), 1e-6);
  assert.equal(incomeStatement(r, false).length, 7);
});
