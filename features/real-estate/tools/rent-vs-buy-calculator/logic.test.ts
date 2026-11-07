import { test } from "node:test";
import assert from "node:assert/strict";
import { RentVsBuyError, compareRentVsBuy, type RentVsBuyInput } from "./logic";

const close = (a: number, b: number, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

const base: RentVsBuyInput = {
  homePrice: 400_000,
  downPct: 20,
  loanRatePct: 6.5,
  loanYears: 30,
  closingPct: 3,
  ownershipPct: 2.2,
  appreciationPct: 3.5,
  monthlyRent: 2_200,
  rentGrowthPct: 3.5,
  investReturnPct: 6,
  sellingPct: 6,
  horizonYears: 10,
  taxBenefitYear: 0,
};

test("default scenario matches an independent monthly simulation", () => {
  const r = compareRentVsBuy(base);
  close(r.emi, 2_022.62, 0.005);
  close(r.upfront, 92_000, 1e-9);
  assert.equal(r.years.length, 10);
  const y1 = r.years[0];
  close(y1.rentPaid, 26_400, 1e-6);
  close(y1.ownCost, 33_211.7, 0.05);
  close(y1.homeValue, 414_000, 0.01);
  close(y1.loanBalance, 316_423.28, 0.01);
  close(y1.buyNetWorth, 72_736.72, 0.05);
  close(y1.rentNetWorth, 104_515.53, 0.05);
  const y5 = r.years[4];
  close(y5.buyNetWorth, 147_014.92, 0.1);
  close(y5.rentNetWorth, 155_655.08, 0.1);
  const y10 = r.years[9];
  close(y10.homeValue, 564_239.5, 0.1);
  close(y10.loanBalance, 271_283.6, 0.1);
  close(y10.buyNetWorth, 259_101.53, 0.1);
  close(y10.rentNetWorth, 220_568.92, 0.1);
  close(r.totalRent, 309_708.78, 0.1);
  close(r.totalOwnCost, 347_596.18, 0.1);
});

test("buying is behind at first and overtakes renting in year 7", () => {
  const r = compareRentVsBuy(base);
  assert.ok(r.years[0].advantage < 0);
  assert.equal(r.breakEvenYear, 7);
  assert.equal(r.winner, "buy");
  close(r.advantage, 259_101.53 - 220_568.92, 0.2);
});

test("a short horizon favours renting", () => {
  const r = compareRentVsBuy({ ...base, horizonYears: 2 });
  assert.equal(r.winner, "rent");
  assert.equal(r.breakEvenYear, null);
});

test("cheap rent beats expensive owning", () => {
  const r = compareRentVsBuy({ ...base, monthlyRent: 1_200, appreciationPct: 1 });
  assert.equal(r.winner, "rent");
});

test("the net cost of buying matches its pieces", () => {
  const r = compareRentVsBuy(base);
  close(r.netCostBuy, r.interestPaid + r.ownershipCosts + r.closingCosts + r.sellingCosts - r.priceGain, 1e-6);
  assert.ok(r.interestPaid > 150_000 && r.interestPaid < 200_000, String(r.interestPaid));
  close(r.sellingCosts, r.homeValueAtEnd * 0.06, 1e-6);
});

test("with no growth and no returns, the totals are plain arithmetic", () => {
  const r = compareRentVsBuy({
    homePrice: 100_000,
    downPct: 100,
    loanRatePct: 0,
    loanYears: 0,
    closingPct: 0,
    ownershipPct: 0,
    appreciationPct: 0,
    monthlyRent: 1_000,
    rentGrowthPct: 0,
    investReturnPct: 0,
    sellingPct: 0,
    horizonYears: 5,
    taxBenefitYear: 0,
  });
  // Buying outright costs nothing monthly; renting costs 1,000 a month and the renter keeps 100,000 invested at 0%.
  close(r.buyNetWorth, 100_000 + 60_000, 1e-6);
  close(r.rentNetWorth, 100_000, 1e-6);
  close(r.totalRent, 60_000, 1e-6);
  assert.equal(r.winner, "buy");
});

test("a tax benefit lowers the cost of owning while the loan runs", () => {
  const without = compareRentVsBuy(base);
  const withBenefit = compareRentVsBuy({ ...base, taxBenefitYear: 2_000 });
  close(without.totalOwnCost - withBenefit.totalOwnCost, 20_000, 1e-6);
  assert.ok(withBenefit.advantage > without.advantage);
});

test("invalid inputs raise errors", () => {
  assert.throws(() => compareRentVsBuy({ ...base, homePrice: 0 }), RentVsBuyError);
  assert.throws(() => compareRentVsBuy({ ...base, downPct: 120 }), RentVsBuyError);
  assert.throws(() => compareRentVsBuy({ ...base, horizonYears: 0 }), RentVsBuyError);
  assert.throws(() => compareRentVsBuy({ ...base, horizonYears: 60 }), RentVsBuyError);
});
