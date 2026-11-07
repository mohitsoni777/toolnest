/**
 * Rental and investment maths shared by the yield, ROI, analyzer and dashboard tools.
 * All figures are before income tax and capital gains tax. Pure functions.
 */
import { balanceAfter, emi } from "./loan";

/** Internal rate of return of yearly cash flows (flows[0] is today). Returns a percentage, or null when none exists. */
export function irr(flows: number[]): number | null {
  if (flows.length < 2) return null;
  const hasOut = flows.some((f) => f < 0);
  const hasIn = flows.some((f) => f > 0);
  if (!hasOut || !hasIn) return null;
  const npv = (r: number) => flows.reduce((s, cf, i) => s + cf / (1 + r) ** i, 0);
  let lo = -0.99;
  let hi = 10;
  let fLo = npv(lo);
  const fHi = npv(hi);
  if (!Number.isFinite(fLo) || !Number.isFinite(fHi) || fLo * fHi > 0) return null;
  for (let i = 0; i < 300; i++) {
    const mid = (lo + hi) / 2;
    const f = npv(mid);
    if (f * fLo > 0) {
      lo = mid;
      fLo = f;
    } else {
      hi = mid;
    }
  }
  return ((lo + hi) / 2) * 100;
}

export interface RentalInput {
  /** Property value or purchase price. */
  value: number;
  monthlyRent: number;
  /** Share of the year the property is empty, in percent. */
  vacancyPct: number;
  /** Fixed yearly costs: property tax, insurance, maintenance, repairs. */
  annualExpenses: number;
  /** Management fee as a percent of collected rent. */
  managementPct: number;
  /** One-time purchase costs as a percent of value (stamp duty, registration, brokerage). */
  purchaseCostPct: number;
  /** Other one-time costs such as renovation or furnishing. */
  upfrontCosts?: number;
  /** Loan details; leave out for an all-cash purchase. */
  loan?: { downPaymentPct: number; ratePct: number; years: number };
}

export interface RentalResult {
  annualRent: number;
  vacancyLoss: number;
  collectedRent: number;
  managementFee: number;
  annualExpenses: number;
  noi: number;
  loanAmount: number;
  downPayment: number;
  purchaseCosts: number;
  totalCost: number;
  /** Cash you put in: down payment plus purchase costs and upfront costs. */
  cashInvested: number;
  monthlyEmi: number;
  annualDebtService: number;
  annualCashFlow: number;
  grossYieldPct: number;
  netYieldPct: number;
  capRatePct: number;
  cashOnCashPct: number | null;
  /** Value ÷ annual rent: years of gross rent that equal the price. */
  grossRentMultiplier: number;
  dscr: number | null;
  breakEvenOccupancyPct: number;
}

export function analyzeRental(i: RentalInput): RentalResult {
  const value = Math.max(0, i.value);
  const annualRent = Math.max(0, i.monthlyRent) * 12;
  const vacancyLoss = annualRent * (clampPct(i.vacancyPct) / 100);
  const collectedRent = annualRent - vacancyLoss;
  const managementFee = collectedRent * (Math.max(0, i.managementPct) / 100);
  const annualExpenses = Math.max(0, i.annualExpenses);
  const noi = collectedRent - managementFee - annualExpenses;

  const purchaseCosts = value * (Math.max(0, i.purchaseCostPct) / 100);
  const upfront = Math.max(0, i.upfrontCosts ?? 0);
  const totalCost = value + purchaseCosts + upfront;

  let loanAmount = 0;
  let monthlyEmi = 0;
  if (i.loan && i.loan.downPaymentPct < 100) {
    loanAmount = value * (1 - clampPct(i.loan.downPaymentPct) / 100);
    monthlyEmi = emi(loanAmount, i.loan.ratePct, Math.round(i.loan.years * 12));
  }
  const downPayment = value - loanAmount;
  const cashInvested = downPayment + purchaseCosts + upfront;
  const annualDebtService = monthlyEmi * 12;
  const annualCashFlow = noi - annualDebtService;

  // Rent you would keep after the management fee if the property were never empty.
  const potentialAfterFee = annualRent * (1 - Math.max(0, i.managementPct) / 100);

  return {
    annualRent,
    vacancyLoss,
    collectedRent,
    managementFee,
    annualExpenses,
    noi,
    loanAmount,
    downPayment,
    purchaseCosts,
    totalCost,
    cashInvested,
    monthlyEmi,
    annualDebtService,
    annualCashFlow,
    grossYieldPct: value > 0 ? (annualRent / value) * 100 : 0,
    netYieldPct: totalCost > 0 ? (noi / totalCost) * 100 : 0,
    capRatePct: value > 0 ? (noi / value) * 100 : 0,
    cashOnCashPct: cashInvested > 0 && loanAmount > 0 ? (annualCashFlow / cashInvested) * 100 : null,
    grossRentMultiplier: annualRent > 0 ? value / annualRent : 0,
    dscr: annualDebtService > 0 ? noi / annualDebtService : null,
    breakEvenOccupancyPct: potentialAfterFee > 0 ? ((annualExpenses + annualDebtService) / potentialAfterFee) * 100 : 0,
  };
}

function clampPct(p: number): number {
  return Math.min(100, Math.max(0, p));
}

export interface InvestInput {
  price: number;
  /** Buying costs as a percent of price. */
  closingCostPct: number;
  /** Renovation, furnishing or other one-time costs. */
  upfrontCosts: number;
  /** Share of the price paid in cash; 100 means no loan. */
  downPaymentPct: number;
  loanRatePct: number;
  loanYears: number;
  /** Rent per month in year 1. */
  monthlyRent: number;
  rentGrowthPct: number;
  vacancyPct: number;
  managementPct: number;
  /** Fixed running costs per year in year 1: tax, insurance, maintenance, repairs. */
  annualExpenses: number;
  expenseGrowthPct: number;
  appreciationPct: number;
  sellingCostPct: number;
  holdYears: number;
}

export interface InvestYear {
  year: number;
  potentialRent: number;
  vacancyLoss: number;
  collectedRent: number;
  managementFee: number;
  expenses: number;
  noi: number;
  debtService: number;
  cashFlow: number;
  cumulativeCashFlow: number;
  /** Market value at the end of the year. */
  propertyValue: number;
  loanBalance: number;
  equity: number;
  /** Total profit if the property were sold at the end of this year, after selling costs. */
  profitIfSold: number;
}

export interface InvestResult {
  loanAmount: number;
  downPayment: number;
  closingCosts: number;
  cashInvested: number;
  monthlyEmi: number;
  years: InvestYear[];
  exitValue: number;
  sellingCosts: number;
  loanPayoff: number;
  netSaleProceeds: number;
  totalRent: number;
  totalExpenses: number;
  totalDebtService: number;
  totalCashFlow: number;
  totalProfit: number;
  /** Total profit ÷ cash invested. */
  roiPct: number;
  /** ROI ÷ holding period. */
  annualRoiPct: number;
  irrPct: number | null;
  equityMultiple: number;
  grossYieldPct: number;
  netYieldPct: number;
  capRatePct: number;
  /** Year-1 cash flow ÷ cash invested. */
  cashOnCashPct: number;
  dscr: number | null;
  breakEvenOccupancyPct: number;
  /** First year in which selling would return at least the cash invested, or null. */
  breakEvenYear: number | null;
  /** Sale price needed at the end of the holding period to get the cash invested back. */
  breakEvenSalePrice: number;
}

export function projectInvestment(i: InvestInput): InvestResult {
  const years = Math.max(1, Math.round(i.holdYears));
  const price = Math.max(0, i.price);
  const down = clampPct(i.downPaymentPct) / 100;
  const loanAmount = price * (1 - down);
  const downPayment = price - loanAmount;
  const closingCosts = price * (Math.max(0, i.closingCostPct) / 100);
  const upfront = Math.max(0, i.upfrontCosts);
  const cashInvested = downPayment + closingCosts + upfront;
  const loanMonths = Math.round(Math.max(0, i.loanYears) * 12);
  const monthlyEmi = loanAmount > 0 && loanMonths > 0 ? emi(loanAmount, i.loanRatePct, loanMonths) : 0;

  const rows: InvestYear[] = [];
  let cumulative = 0;
  let totalRent = 0;
  let totalExpenses = 0;
  let totalDebt = 0;
  for (let y = 1; y <= years; y++) {
    const potentialRent = Math.max(0, i.monthlyRent) * 12 * (1 + i.rentGrowthPct / 100) ** (y - 1);
    const vacancyLoss = potentialRent * (clampPct(i.vacancyPct) / 100);
    const collectedRent = potentialRent - vacancyLoss;
    const managementFee = collectedRent * (Math.max(0, i.managementPct) / 100);
    const expenses = Math.max(0, i.annualExpenses) * (1 + i.expenseGrowthPct / 100) ** (y - 1);
    const noi = collectedRent - managementFee - expenses;
    const activeMonths = Math.min(12, Math.max(0, loanMonths - 12 * (y - 1)));
    const debtService = loanAmount > 0 ? monthlyEmi * activeMonths : 0;
    const cashFlow = noi - debtService;
    cumulative += cashFlow;
    const propertyValue = price * (1 + i.appreciationPct / 100) ** y;
    const loanBalance = loanAmount > 0 && loanMonths > 0 ? balanceAfter(loanAmount, i.loanRatePct, loanMonths, 12 * y) : 0;
    const profitIfSold = cumulative + propertyValue * (1 - Math.max(0, i.sellingCostPct) / 100) - loanBalance - cashInvested;
    rows.push({
      year: y,
      potentialRent,
      vacancyLoss,
      collectedRent,
      managementFee,
      expenses,
      noi,
      debtService,
      cashFlow,
      cumulativeCashFlow: cumulative,
      propertyValue,
      loanBalance,
      equity: propertyValue - loanBalance,
      profitIfSold,
    });
    totalRent += collectedRent;
    totalExpenses += expenses + managementFee;
    totalDebt += debtService;
  }

  const last = rows[rows.length - 1];
  const exitValue = last.propertyValue;
  const sellingCosts = exitValue * (Math.max(0, i.sellingCostPct) / 100);
  const loanPayoff = last.loanBalance;
  const netSaleProceeds = exitValue - sellingCosts - loanPayoff;
  const totalCashFlow = last.cumulativeCashFlow;
  const totalProfit = totalCashFlow + netSaleProceeds - cashInvested;

  const flows = [-cashInvested, ...rows.map((r) => r.cashFlow)];
  flows[flows.length - 1] += netSaleProceeds;

  const y1 = rows[0];
  const potentialAfterFee = y1.potentialRent * (1 - Math.max(0, i.managementPct) / 100);
  const totalCost = price + closingCosts + upfront;
  const breakEvenYear = rows.find((r) => r.profitIfSold >= 0)?.year ?? null;

  // Sale price S with all other flows unchanged: S(1 − sell%) − payoff + totalCashFlow = cashInvested.
  const sellFactor = 1 - Math.max(0, i.sellingCostPct) / 100;
  const breakEvenSalePrice = sellFactor > 0 ? (cashInvested - totalCashFlow + loanPayoff) / sellFactor : 0;

  return {
    loanAmount,
    downPayment,
    closingCosts,
    cashInvested,
    monthlyEmi,
    years: rows,
    exitValue,
    sellingCosts,
    loanPayoff,
    netSaleProceeds,
    totalRent,
    totalExpenses,
    totalDebtService: totalDebt,
    totalCashFlow,
    totalProfit,
    roiPct: cashInvested > 0 ? (totalProfit / cashInvested) * 100 : 0,
    annualRoiPct: cashInvested > 0 ? (totalProfit / cashInvested / years) * 100 : 0,
    irrPct: cashInvested > 0 ? irr(flows) : null,
    equityMultiple: cashInvested > 0 ? (cashInvested + totalProfit) / cashInvested : 0,
    grossYieldPct: price > 0 ? (y1.potentialRent / price) * 100 : 0,
    netYieldPct: totalCost > 0 ? (y1.noi / totalCost) * 100 : 0,
    capRatePct: price > 0 ? (y1.noi / price) * 100 : 0,
    cashOnCashPct: cashInvested > 0 ? (y1.cashFlow / cashInvested) * 100 : 0,
    dscr: y1.debtService > 0 ? y1.noi / y1.debtService : null,
    breakEvenOccupancyPct: potentialAfterFee > 0 ? ((y1.expenses + y1.debtService) / potentialAfterFee) * 100 : 0,
    breakEvenYear,
    breakEvenSalePrice,
  };
}
