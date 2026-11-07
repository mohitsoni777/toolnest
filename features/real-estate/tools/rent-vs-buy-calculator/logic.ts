import { balanceAfter, emi } from "../../_shared/real-estate-p0-1/loan";

export interface RentVsBuyInput {
  homePrice: number;
  /** Down payment as a percent of the price. */
  downPct: number;
  loanRatePct: number;
  loanYears: number;
  /** One-time buying costs (closing, stamp duty, registration) as a percent of the price. */
  closingPct: number;
  /** Yearly property tax, insurance and maintenance as a percent of the home's current value. */
  ownershipPct: number;
  appreciationPct: number;
  monthlyRent: number;
  rentGrowthPct: number;
  /** Yearly return you could earn by investing money instead of tying it up in the home. */
  investReturnPct: number;
  /** Selling costs as a percent of the sale price when you sell at the end. */
  sellingPct: number;
  horizonYears: number;
  /** Yearly tax saving from the loan while it runs. */
  taxBenefitYear: number;
}

export interface RentVsBuyYear {
  year: number;
  rentPaid: number;
  /** EMI plus ownership costs minus tax benefit, for the year. */
  ownCost: number;
  homeValue: number;
  loanBalance: number;
  /** Net worth at the end of the year if you bought and sold then, including savings invested. */
  buyNetWorth: number;
  /** Net worth at the end of the year if you rented and invested the rest. */
  rentNetWorth: number;
  /** Buying minus renting. Positive means buying is ahead. */
  advantage: number;
}

export interface RentVsBuyResult {
  loan: number;
  downPayment: number;
  closingCosts: number;
  /** Cash needed up front: down payment plus closing costs. */
  upfront: number;
  emi: number;
  /** Year-1 monthly cost of owning: EMI plus ownership costs, minus tax benefit. */
  monthlyOwnYear1: number;
  years: RentVsBuyYear[];
  buyNetWorth: number;
  rentNetWorth: number;
  advantage: number;
  winner: "buy" | "rent" | "tie";
  /** First year from which buying stays ahead of renting, or null. */
  breakEvenYear: number | null;
  totalRent: number;
  totalOwnCost: number;
  interestPaid: number;
  ownershipCosts: number;
  sellingCosts: number;
  homeValueAtEnd: number;
  /** Home value at the end minus the purchase price. */
  priceGain: number;
  /** Interest, ownership costs, buying and selling costs less price gain and tax benefits, before opportunity cost. */
  netCostBuy: number;
}

export class RentVsBuyError extends Error {}

export function compareRentVsBuy(i: RentVsBuyInput): RentVsBuyResult {
  if (!(i.homePrice > 0)) throw new RentVsBuyError("Enter a home price greater than zero.");
  if (i.downPct < 0 || i.downPct > 100) throw new RentVsBuyError("The down payment must be between 0% and 100% of the price.");
  const horizon = Math.round(i.horizonYears);
  if (horizon < 1 || horizon > 40) throw new RentVsBuyError("The time horizon must be between 1 and 40 years.");

  const downPayment = (i.homePrice * i.downPct) / 100;
  const loan = i.homePrice - downPayment;
  const closingCosts = (i.homePrice * Math.max(0, i.closingPct)) / 100;
  const loanMonths = Math.round(i.loanYears * 12);
  const monthlyEmi = loan > 0 && loanMonths > 0 ? emi(loan, i.loanRatePct, loanMonths) : 0;
  const monthlyReturn = (1 + i.investReturnPct / 100) ** (1 / 12) - 1;
  const monthlyGrowth = (1 + i.appreciationPct / 100) ** (1 / 12);

  let renterPortfolio = downPayment + closingCosts;
  let buyerPortfolio = 0;
  let value = i.homePrice;
  let yearRent = 0;
  let yearOwn = 0;
  let totalRent = 0;
  let totalOwn = 0;
  let totalEmi = 0;
  let ownershipCosts = 0;
  let monthlyOwnYear1 = 0;
  const years: RentVsBuyYear[] = [];

  for (let t = 1; t <= horizon * 12; t++) {
    const rent = Math.max(0, i.monthlyRent) * (1 + i.rentGrowthPct / 100) ** Math.floor((t - 1) / 12);
    const upkeep = (Math.max(0, i.ownershipPct) / 100 / 12) * value;
    value *= monthlyGrowth;
    const loanActive = t <= loanMonths;
    const payment = loanActive ? monthlyEmi : 0;
    const benefit = loanActive && loan > 0 ? Math.max(0, i.taxBenefitYear) / 12 : 0;
    const ownCost = payment + upkeep - benefit;
    if (t === 1) monthlyOwnYear1 = ownCost;

    const gap = ownCost - rent;
    renterPortfolio = renterPortfolio * (1 + monthlyReturn) + Math.max(gap, 0);
    buyerPortfolio = buyerPortfolio * (1 + monthlyReturn) + Math.max(-gap, 0);

    yearRent += rent;
    yearOwn += ownCost;
    totalEmi += payment;
    ownershipCosts += upkeep;
    if (t % 12 === 0) {
      const balance = loan > 0 && loanMonths > 0 ? balanceAfter(loan, i.loanRatePct, loanMonths, t) : 0;
      const buyNetWorth = value * (1 - Math.max(0, i.sellingPct) / 100) - balance + buyerPortfolio;
      years.push({
        year: t / 12,
        rentPaid: yearRent,
        ownCost: yearOwn,
        homeValue: value,
        loanBalance: balance,
        buyNetWorth,
        rentNetWorth: renterPortfolio,
        advantage: buyNetWorth - renterPortfolio,
      });
      totalRent += yearRent;
      totalOwn += yearOwn;
      yearRent = 0;
      yearOwn = 0;
    }
  }

  const last = years[years.length - 1];
  const sellingCosts = last.homeValue * (Math.max(0, i.sellingPct) / 100);
  const principalRepaid = loan - last.loanBalance;
  const interestPaid = Math.max(0, totalEmi - principalRepaid);
  const taxBenefits = loan > 0 ? Math.max(0, i.taxBenefitYear) * Math.min(horizon, i.loanYears) : 0;
  const advantage = last.advantage;

  let breakEvenYear: number | null = null;
  for (let k = years.length - 1; k >= 0 && years[k].advantage >= 0; k--) breakEvenYear = years[k].year;

  return {
    loan,
    downPayment,
    closingCosts,
    upfront: downPayment + closingCosts,
    emi: monthlyEmi,
    monthlyOwnYear1,
    years,
    buyNetWorth: last.buyNetWorth,
    rentNetWorth: last.rentNetWorth,
    advantage,
    winner: Math.abs(advantage) < 1 ? "tie" : advantage > 0 ? "buy" : "rent",
    breakEvenYear,
    totalRent,
    totalOwnCost: totalOwn,
    interestPaid,
    ownershipCosts,
    sellingCosts,
    homeValueAtEnd: last.homeValue,
    priceGain: last.homeValue - i.homePrice,
    netCostBuy: interestPaid + ownershipCosts + closingCosts + sellingCosts - (last.homeValue - i.homePrice) - taxBenefits,
  };
}
