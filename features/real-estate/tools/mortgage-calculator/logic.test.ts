import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeMortgage } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base = { principal: 350_000, annualRatePct: 6.5, months: 360, extraMonthly: 0, propertyTaxYear: 0, insuranceYear: 0, hoaMonth: 0 };

test("30-year loan at 6.5% matches the standard EMI figures", () => {
  const a = analyzeMortgage(base);
  close(a.emi, 2212.24, 0.005);
  close(a.plan.totalInterest, 446_405.71, 0.05);
  close(a.plan.totalPaid, 796_405.71, 0.05);
  assert.equal(a.plan.months, 360);
  assert.equal(a.interestSaved, 0);
  assert.equal(a.monthsSaved, 0);
  close(a.monthlyOutgo, a.emi, 1e-9);
});

test("first year interest share is high on a long loan", () => {
  const a = analyzeMortgage(base);
  assert.ok(a.firstYearInterestPct > 80 && a.firstYearInterestPct < 90, String(a.firstYearInterestPct));
  close(a.interestSharePct, (446_405.71 / 796_405.71) * 100, 1e-4);
});

test("an extra $200 a month saves about $108,000 and 6 years 2 months", () => {
  const a = analyzeMortgage({ ...base, extraMonthly: 200 });
  assert.equal(a.plan.months, 286);
  assert.equal(a.monthsSaved, 74);
  close(a.plan.totalInterest, 338_308.88, 0.05);
  close(a.interestSaved, 108_096.83, 0.1);
  close(a.monthlyOutgo, 2412.24, 0.005);
});

test("tax, insurance and HOA are added to the monthly outgo", () => {
  const a = analyzeMortgage({ ...base, propertyTaxYear: 4_200, insuranceYear: 1_200, hoaMonth: 85 });
  close(a.monthlyTax, 350, 1e-9);
  close(a.monthlyInsurance, 100, 1e-9);
  close(a.monthlyOutgo, 2212.24 + 350 + 100 + 85, 0.005);
});

test("zero interest splits the loan evenly", () => {
  const a = analyzeMortgage({ ...base, annualRatePct: 0, principal: 120_000, months: 120 });
  assert.equal(a.emi, 1000);
  assert.equal(a.plan.totalInterest, 0);
  assert.equal(a.firstYearInterestPct, 0);
});

test("a short loan pays off in the requested months", () => {
  const a = analyzeMortgage({ ...base, principal: 10_000, months: 6 });
  assert.equal(a.plan.rows.length, 6);
  assert.equal(a.plan.rows[5].balance, 0);
});
