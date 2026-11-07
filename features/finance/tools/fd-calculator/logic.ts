import { parseIsoDate } from "../../_shared/finance-p0-1/math";

/** Compounding periods per year for each FD option; 0 means simple interest paid at maturity. */
export const FD_PERIODS: Record<string, number> = { monthly: 12, quarterly: 4, halfyearly: 2, yearly: 1, simple: 0 };

/**
 * Maturity value of a cumulative FD. Interest compounds at the end of every full period; any days left over
 * at the end earn simple interest at the same rate (how banks credit a partial last period).
 * `perYear` of 0 means simple interest for the whole tenure.
 */
export function fdMaturity(principal: number, ratePct: number, years: number, perYear: number): number {
  const r = ratePct / 100;
  if (perYear === 0) return principal * (1 + r * years);
  const periods = years * perYear;
  const full = Math.floor(periods + 1e-9);
  const stub = Math.max(0, periods - full);
  return principal * (1 + r / perYear) ** full * (1 + (r / perYear) * stub);
}

/** Simple interest paid out each period (monthly, quarterly, half-yearly or yearly payout FDs). */
export function fdPayout(principal: number, ratePct: number, perYear: number): number {
  return (principal * (ratePct / 100)) / perYear;
}

/** Annualized yield (percent) that takes `principal` to `maturity` over `years`. */
export function annualYieldPct(principal: number, maturity: number, years: number): number {
  if (principal <= 0 || years <= 0) return 0;
  return ((maturity / principal) ** (1 / years) - 1) * 100;
}

export interface FdRow {
  /** End of the period, in years from the start. */
  at: number;
  interest: number;
  /** Cumulative interest. */
  total: number;
  balance: number;
}

/**
 * Rows at the end of each step (`stepYears` long, last row ends at `years`).
 * For payout FDs the balance stays at the principal and interest is the simple amount paid in the step.
 */
export function fdRows(principal: number, ratePct: number, years: number, perYear: number, stepYears: number, payout: boolean): FdRow[] {
  const count = Math.max(1, Math.ceil(years / stepYears - 1e-9));
  const rows: FdRow[] = [];
  let prevTotal = 0;
  for (let k = 1; k <= count; k++) {
    const at = Math.min(k * stepYears, years);
    const total = payout ? principal * (ratePct / 100) * at : fdMaturity(principal, ratePct, at, perYear) - principal;
    rows.push({ at, interest: total - prevTotal, total, balance: payout ? principal : principal + total });
    prevTotal = total;
  }
  return rows;
}

export type TenureUnit = "years" | "months" | "days";

export function tenureYears(value: number, unit: TenureUnit | string): number {
  if (unit === "months") return value / 12;
  if (unit === "days") return value / 365;
  return value;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** ISO date after adding the tenure (months are calendar months; the day is clamped to the month's length). */
export function maturityDate(startIso: string, value: number, unit: TenureUnit | string): string | null {
  const d = parseIsoDate(startIso);
  if (!d) return null;
  if (unit === "days") {
    const t = new Date(Date.UTC(d.year, d.month - 1, d.day + Math.round(value)));
    return t.toISOString().slice(0, 10);
  }
  const months = Math.round(unit === "months" ? value : value * 12);
  const idx = d.year * 12 + (d.month - 1) + months;
  const year = Math.floor(idx / 12);
  const month = (idx % 12) + 1;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Math.min(d.day, last);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** "5 Oct 2031". */
export function formatIsoDate(iso: string): string {
  const d = parseIsoDate(iso);
  return d ? `${d.day} ${MONTH_NAMES[d.month - 1]} ${d.year}` : "—";
}
