import { projectInvestment, type InvestResult } from "../../_shared/real-estate-p0-1/invest";

export interface RoiInput {
  price: number;
  /** Buying costs as a percent of the price. */
  closingPct: number;
  /** Renovation and other upfront costs. */
  renovation: number;
  monthlyRent: number;
  vacancyPct: number;
  /** Running costs per year: tax, insurance, maintenance, repairs. */
  annualExpenses: number;
  rentGrowthPct: number;
  expenseGrowthPct: number;
  holdYears: number;
  appreciationPct: number;
  sellingPct: number;
  loan: { downPaymentPct: number; ratePct: number; years: number } | null;
}

export function runRoi(i: RoiInput): InvestResult {
  return projectInvestment({
    price: i.price,
    closingCostPct: i.closingPct,
    upfrontCosts: i.renovation,
    downPaymentPct: i.loan ? i.loan.downPaymentPct : 100,
    loanRatePct: i.loan ? i.loan.ratePct : 0,
    loanYears: i.loan ? i.loan.years : 0,
    monthlyRent: i.monthlyRent,
    rentGrowthPct: i.rentGrowthPct,
    vacancyPct: i.vacancyPct,
    managementPct: 0,
    annualExpenses: i.annualExpenses,
    expenseGrowthPct: i.expenseGrowthPct,
    appreciationPct: i.appreciationPct,
    sellingCostPct: i.sellingPct,
    holdYears: i.holdYears,
  });
}

export interface ProfitPart {
  label: string;
  /** Positive adds to profit, negative reduces it. */
  value: number;
}

/** The pieces that add up to the net profit: cash in, rent, costs, loan payments and the sale. */
export function profitBreakdown(r: InvestResult): ProfitPart[] {
  const parts: ProfitPart[] = [
    { label: "Cash invested", value: -r.cashInvested },
    { label: "Rent collected", value: r.totalRent },
    { label: "Running costs", value: -r.totalExpenses },
  ];
  if (r.totalDebtService > 0) parts.push({ label: "Loan payments", value: -r.totalDebtService });
  parts.push({ label: "Net sale proceeds", value: r.netSaleProceeds });
  return parts;
}
