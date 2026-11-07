import { describeYears, simpleInterest } from "../../_shared/finance-p0-1/math";

export type SolveFor = "interest" | "principal" | "rate" | "time";

/** Principal that earns `interest` at `ratePctPerYear` over `years`. */
export function solvePrincipal(interest: number, ratePctPerYear: number, years: number): number {
  return interest / ((ratePctPerYear / 100) * years);
}

/** Yearly rate (percent) at which `principal` earns `interest` over `years`. */
export function solveRatePct(interest: number, principal: number, years: number): number {
  return (interest / (principal * years)) * 100;
}

/** Years needed for `principal` to earn `interest` at `ratePctPerYear`. */
export function solveYears(interest: number, principal: number, ratePctPerYear: number): number {
  return interest / (principal * (ratePctPerYear / 100));
}

export interface SimpleRow {
  label: string;
  /** Interest earned in this period. */
  interest: number;
  /** Interest earned so far. */
  totalInterest: number;
  /** Principal plus interest so far. */
  balance: number;
}

/**
 * Growth table. Monthly rows up to two years, yearly rows after that; the last row ends exactly at `years`
 * (labelled "(partial)" when it is shorter than a full period).
 */
export function simpleSchedule(principal: number, ratePctPerYear: number, years: number): SimpleRow[] {
  if (!(years > 0)) return [];
  const monthly = years <= 2;
  const step = monthly ? 1 / 12 : 1;
  const count = Math.ceil(years / step - 1e-9);
  const rows: SimpleRow[] = [];
  let prevT = 0;
  for (let k = 1; k <= count; k++) {
    const t = Math.min(k * step, years);
    const partial = t < k * step - 1e-9;
    const total = simpleInterest(principal, ratePctPerYear, t);
    rows.push({
      label: `${monthly ? "Month" : "Year"} ${k}${partial ? " (partial)" : ""}`,
      interest: simpleInterest(principal, ratePctPerYear, t - prevT),
      totalInterest: total,
      balance: principal + total,
    });
    prevT = t;
  }
  return rows;
}

/** "18 months (1.5 years)" style summary used in the worked steps; whole years are not repeated. */
export function timeSummary(years: number): string {
  const plain = describeYears(years);
  const decimal = Math.round(years * 10_000) / 10_000;
  if (Number.isInteger(decimal)) return plain;
  return `${plain} (${decimal} years)`;
}
