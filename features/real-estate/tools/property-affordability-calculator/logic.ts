import { emiFactor } from "../../_shared/real-estate-p0-1/loan";

export interface AffordabilityInput {
  /** Household take-home income per month. */
  income: number;
  /** Living expenses per month, excluding housing and loan EMIs. */
  expenses: number;
  /** Loan EMIs and other debt payments per month. */
  debts: number;
  /** Cash you can put into the purchase: down payment plus closing costs. */
  savings: number;
  annualRatePct: number;
  months: number;
  /** Smallest down payment the lender accepts, as a percent of the price. */
  minDownPct: number;
  /** Closing, stamp duty and registration costs as a percent of the price. */
  closingCostPct: number;
  /** Property tax, insurance and upkeep per year as a percent of the price. */
  runningCostPct: number;
  /** Share of income, in percent, you are willing to spend on all loan payments in the balanced case. */
  limitPct: number;
}

export type AffordabilityLevel = "conservative" | "balanced" | "stretch";

export interface LevelResult {
  level: AffordabilityLevel;
  label: string;
  /** Share of income allowed for all loan payments. */
  sharePct: number;
  /** Largest monthly housing payment (EMI + running costs) at this level. */
  housingCap: number;
  price: number;
  downPayment: number;
  downPct: number;
  loan: number;
  closingCosts: number;
  emi: number;
  runningCosts: number;
  /** EMI plus running costs. */
  monthlyTotal: number;
  /** Income left after expenses, debts and the housing payment. */
  leftover: number;
  limitedBy: "income" | "free cash" | "savings";
  /** Price divided by yearly income. */
  priceToIncome: number;
}

const LEVELS: { level: AffordabilityLevel; label: string; delta: number }[] = [
  { level: "conservative", label: "Conservative", delta: -10 },
  { level: "balanced", label: "Balanced", delta: 0 },
  { level: "stretch", label: "Stretch", delta: 10 },
];

/**
 * Largest price you can pay. With all your cash S used for the down payment D and closing costs k·P,
 * the loan is P(1 + k) − S, so the housing payment is f·(P(1 + k) − S) + c·P, which gives a closed form.
 * `f` is the EMI per unit of loan and `c` the monthly running cost per unit of price.
 */
export function maxPrice(housingCap: number, savings: number, f: number, k: number, c: number, minDown: number): { price: number; bySavings: number; byIncome: number } {
  const S = Math.max(0, savings);
  const H = Math.max(0, housingCap);
  let byIncome = (H + f * S) / (f * (1 + k) + c);
  // When the cap cannot even cover running costs on a cash purchase, running costs are the limit.
  if (c > 0 && H < (c * S) / (1 + k)) byIncome = H / c;
  const bySavings = S / (minDown + k);
  return { price: Math.max(0, Math.min(byIncome, bySavings)), bySavings, byIncome };
}

export function assessAffordability(i: AffordabilityInput): LevelResult[] {
  const months = Math.round(i.months);
  const f = emiFactor(i.annualRatePct, months);
  const k = Math.max(0, i.closingCostPct) / 100;
  const c = Math.max(0, i.runningCostPct) / 100 / 12;
  const m = Math.max(0, i.minDownPct) / 100;
  const income = Math.max(0, i.income);
  const freeCash = income - Math.max(0, i.expenses) - Math.max(0, i.debts);

  return LEVELS.map(({ level, label, delta }) => {
    const sharePct = Math.max(0, i.limitPct + delta);
    const shareCap = (sharePct / 100) * income - Math.max(0, i.debts);
    const cashCap = freeCash;
    const housingCap = Math.max(0, Math.min(shareCap, cashCap));
    const { price, bySavings, byIncome } = maxPrice(housingCap, i.savings, f, k, c, m);
    const closingCosts = price * k;
    const downPayment = Math.min(price, Math.max(0, i.savings) - closingCosts);
    const loan = Math.max(0, price - downPayment);
    const emi = f * loan;
    const runningCosts = c * price;
    const monthlyTotal = emi + runningCosts;
    return {
      level,
      label,
      sharePct,
      housingCap,
      price,
      downPayment: Math.max(0, downPayment),
      downPct: price > 0 ? (Math.max(0, downPayment) / price) * 100 : 0,
      loan,
      closingCosts,
      emi,
      runningCosts,
      monthlyTotal,
      leftover: income - Math.max(0, i.expenses) - Math.max(0, i.debts) - monthlyTotal,
      limitedBy: bySavings < byIncome ? "savings" : cashCap < shareCap ? "free cash" : "income",
      priceToIncome: income > 0 ? price / (income * 12) : 0,
    };
  });
}
