import { emi, monthsToSave } from "../../_shared/real-estate-p0-1/loan";

export type DownPaymentMode = "percent" | "amount" | "loan";

export interface DownPaymentInput {
  price: number;
  /** Which of the three numbers you know. */
  mode: DownPaymentMode;
  downPct: number;
  downAmount: number;
  loanAmount: number;
  /** Closing, stamp duty, registration and brokerage as a percent of the price. */
  closingCostPct: number;
  otherUpfront: number;
  annualRatePct: number;
  months: number;
  savings: number;
  monthlySavings: number;
  savingsReturnPct: number;
}

export interface DownPaymentOption {
  pct: number;
  downPayment: number;
  loan: number;
  emi: number;
  totalInterest: number;
}

export interface DownPaymentResult {
  downPayment: number;
  downPct: number;
  loan: number;
  ltvPct: number;
  closingCosts: number;
  otherUpfront: number;
  /** Cash needed at purchase: down payment plus closing and other upfront costs. */
  initialPayment: number;
  emi: number;
  totalInterest: number;
  totalPayment: number;
  /** True when the down payment is under 20%, where lenders in some countries ask for mortgage insurance. */
  lowDownPayment: boolean;
  /** Initial payment not yet covered by savings. */
  shortfall: number;
  /** Months of saving still needed; 0 when savings already cover it, null when no monthly saving is entered. */
  monthsToGoal: number | null;
  options: DownPaymentOption[];
}

export class DownPaymentError extends Error {}

/** Splits the price into down payment and loan from whichever number the user knows. */
export function splitPrice(i: Pick<DownPaymentInput, "price" | "mode" | "downPct" | "downAmount" | "loanAmount">): { down: number; loan: number } {
  let down: number;
  if (i.mode === "percent") {
    if (i.downPct < 0 || i.downPct > 100) throw new DownPaymentError("The down payment must be between 0% and 100% of the price.");
    down = (i.price * i.downPct) / 100;
  } else if (i.mode === "amount") {
    if (i.downAmount < 0) throw new DownPaymentError("The down payment cannot be negative.");
    if (i.downAmount > i.price) throw new DownPaymentError("The down payment is larger than the property price.");
    down = i.downAmount;
  } else {
    if (i.loanAmount < 0) throw new DownPaymentError("The loan amount cannot be negative.");
    if (i.loanAmount > i.price) throw new DownPaymentError("The loan amount is larger than the property price.");
    down = i.price - i.loanAmount;
  }
  return { down, loan: i.price - down };
}

const STANDARD_PERCENTS = [5, 10, 15, 20, 25, 30, 40, 50];

export function planDownPayment(i: DownPaymentInput): DownPaymentResult {
  const { down, loan } = splitPrice(i);
  const months = Math.round(i.months);
  const closingCosts = (i.price * Math.max(0, i.closingCostPct)) / 100;
  const otherUpfront = Math.max(0, i.otherUpfront);
  const initialPayment = down + closingCosts + otherUpfront;
  const monthly = emi(loan, i.annualRatePct, months);
  const totalPayment = monthly * months;
  const downPct = i.price > 0 ? (down / i.price) * 100 : 0;

  const option = (pct: number): DownPaymentOption => {
    const d = (i.price * pct) / 100;
    const l = i.price - d;
    const e = emi(l, i.annualRatePct, months);
    return { pct, downPayment: d, loan: l, emi: e, totalInterest: Math.max(0, e * months - l) };
  };
  const pcts = STANDARD_PERCENTS.some((p) => Math.abs(p - downPct) < 0.005) ? STANDARD_PERCENTS : [...STANDARD_PERCENTS, downPct].sort((a, b) => a - b);

  const shortfall = Math.max(0, initialPayment - Math.max(0, i.savings));
  return {
    downPayment: down,
    downPct,
    loan,
    ltvPct: i.price > 0 ? (loan / i.price) * 100 : 0,
    closingCosts,
    otherUpfront,
    initialPayment,
    emi: monthly,
    totalInterest: Math.max(0, totalPayment - loan),
    totalPayment,
    lowDownPayment: downPct < 20,
    shortfall,
    monthsToGoal: i.monthlySavings > 0 || i.savings >= initialPayment ? monthsToSave(initialPayment, Math.max(0, i.savings), Math.max(0, i.monthlySavings), i.savingsReturnPct) : null,
    options: pcts.map(option),
  };
}
