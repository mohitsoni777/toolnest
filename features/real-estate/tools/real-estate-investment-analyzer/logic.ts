import type { InvestResult } from "../../_shared/real-estate-p0-1/invest";

export type CheckStatus = "pass" | "fail" | "info";

export interface Check {
  id: "cashflow" | "coc" | "irr" | "leverage" | "dscr" | "occupancy" | "rent-to-price";
  label: string;
  status: CheckStatus;
  /** The property's figure. Null when it cannot be computed. */
  value: number | null;
  /** The threshold it is compared with, or null. */
  target: number | null;
  unit: "money" | "percent" | "times";
  /** How the check is read: "at least" or "at most". */
  direction: "min" | "max";
}

export interface ScorecardInput {
  targetCashOnCashPct: number;
  targetIrrPct: number;
  loanRatePct: number;
  hasLoan: boolean;
  monthlyRent: number;
  price: number;
}

/** Lenders commonly ask for a debt service coverage ratio of about 1.2 to 1.25 or better. */
export const MIN_DSCR = 1.25;
/** A property that needs more than this share of the year rented to pay its bills has little safety margin. */
export const MAX_BREAK_EVEN_OCCUPANCY_PCT = 85;
/** The "1% rule": monthly rent of at least 1% of the price. A rough screen only. */
export const RENT_TO_PRICE_RULE_PCT = 1;

/** Screens the year-1 numbers against the user's targets and common rules of thumb. */
export function scorecard(r: InvestResult, t: ScorecardInput): Check[] {
  const y1 = r.years[0];
  const checks: Check[] = [
    {
      id: "cashflow",
      label: "Cash flow is not negative in year 1",
      status: y1.cashFlow >= 0 ? "pass" : "fail",
      value: y1.cashFlow,
      target: 0,
      unit: "money",
      direction: "min",
    },
    {
      id: "coc",
      label: "Cash-on-cash return meets your target",
      status: r.cashOnCashPct >= t.targetCashOnCashPct ? "pass" : "fail",
      value: r.cashOnCashPct,
      target: t.targetCashOnCashPct,
      unit: "percent",
      direction: "min",
    },
    {
      id: "irr",
      label: "IRR meets your target",
      status: r.irrPct === null ? "info" : r.irrPct >= t.targetIrrPct ? "pass" : "fail",
      value: r.irrPct,
      target: t.targetIrrPct,
      unit: "percent",
      direction: "min",
    },
  ];
  if (t.hasLoan) {
    checks.push(
      {
        id: "leverage",
        label: "Cap rate is above the loan rate",
        status: r.capRatePct >= t.loanRatePct ? "pass" : "fail",
        value: r.capRatePct,
        target: t.loanRatePct,
        unit: "percent",
        direction: "min",
      },
      {
        id: "dscr",
        label: "Debt service coverage is at least 1.25",
        status: r.dscr === null ? "info" : r.dscr >= MIN_DSCR ? "pass" : "fail",
        value: r.dscr,
        target: MIN_DSCR,
        unit: "times",
        direction: "min",
      },
    );
  }
  checks.push(
    {
      id: "occupancy",
      label: "Break-even occupancy is 85% or lower",
      status: r.breakEvenOccupancyPct <= MAX_BREAK_EVEN_OCCUPANCY_PCT ? "pass" : "fail",
      value: r.breakEvenOccupancyPct,
      target: MAX_BREAK_EVEN_OCCUPANCY_PCT,
      unit: "percent",
      direction: "max",
    },
    {
      id: "rent-to-price",
      label: "Monthly rent is at least 1% of the price (rule of thumb)",
      status: t.price > 0 && (t.monthlyRent / t.price) * 100 >= RENT_TO_PRICE_RULE_PCT ? "pass" : "fail",
      value: t.price > 0 ? (t.monthlyRent / t.price) * 100 : null,
      target: RENT_TO_PRICE_RULE_PCT,
      unit: "percent",
      direction: "min",
    },
  );
  return checks;
}

/** Value, loan balance and equity at the end of each year, starting with year 0 at purchase. */
export function equitySeries(r: InvestResult, price: number): { labels: string[]; value: number[]; loan: number[]; equity: number[] } {
  const value = [price, ...r.years.map((y) => y.propertyValue)];
  const loan = [r.loanAmount, ...r.years.map((y) => y.loanBalance)];
  return {
    labels: ["Y0", ...r.years.map((y) => `Y${y.year}`)],
    value,
    loan,
    equity: value.map((x, i) => x - loan[i]),
  };
}
