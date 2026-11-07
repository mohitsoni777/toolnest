import type { CalcTable } from "@/components/tool-kit";
import { loanByYear, monthLabel, type LoanRow, type LoanSchedule } from "./math";

export interface LoanTableOptions {
  rows: LoanRow[];
  /** Yearly totals of `rows`. */
  years: ReturnType<typeof loanByYear>;
  /** ISO start date, or "" for plain month numbers. */
  start: string;
  monthly: boolean;
  hasExtra: boolean;
  money: (n: number) => string;
}

/** Repayment schedule table: yearly or month-by-month, with an "Extra" column when prepayments are used. */
export function loanTable(o: LoanTableOptions): CalcTable {
  const extraCol = o.hasExtra ? ["Extra"] : [];
  if (o.monthly) {
    return {
      title: "Monthly schedule",
      columns: [o.start ? "Date" : "Month", "Payment", "Principal", "Interest", ...extraCol, "Balance"],
      rows: o.rows.map((r) => [
        o.start ? (monthLabel(o.start, r.month) ?? r.month) : r.month,
        o.money(r.payment),
        o.money(r.principal),
        o.money(r.interest),
        ...(o.hasExtra ? [o.money(r.extra)] : []),
        o.money(r.balance),
      ]),
      maxHeight: 420,
    };
  }
  return {
    title: "Yearly schedule",
    columns: ["Year", "Paid", "Principal", "Interest", ...extraCol, "Balance"],
    rows: o.years.map((y) => [y.year, o.money(y.payment), o.money(y.principal), o.money(y.interest), ...(o.hasExtra ? [o.money(y.extra)] : []), o.money(y.balance)]),
  };
}

export interface BalanceSeriesOptions {
  amount: number;
  months: number;
  scheduled: LoanSchedule;
  plan: LoanSchedule;
  hasExtra: boolean;
}

/** Labels and series for a "remaining balance" line chart (monthly points up to 24 months, yearly after that). */
export function balanceSeries(o: BalanceSeriesOptions): { labels: string[]; series: { name: string; values: number[] }[] } {
  const short = o.months <= 24;
  const scheduledYears = loanByYear(o.scheduled.rows);
  const planYears = loanByYear(o.plan.rows);
  const labels = short ? ["Start", ...o.scheduled.rows.map((r) => `M${r.month}`)] : ["Start", ...scheduledYears.map((y) => `Y${y.year}`)];
  const scheduledValues = short ? [o.amount, ...o.scheduled.rows.map((r) => r.balance)] : [o.amount, ...scheduledYears.map((y) => y.balance)];
  const planValues = short
    ? [o.amount, ...o.scheduled.rows.map((_, i) => o.plan.rows[i]?.balance ?? 0)]
    : [o.amount, ...scheduledYears.map((_, i) => planYears[i]?.balance ?? 0)];
  return {
    labels,
    series: o.hasExtra
      ? [
          { name: "With prepayments", values: planValues },
          { name: "As scheduled", values: scheduledValues },
        ]
      : [{ name: "Balance", values: scheduledValues }],
  };
}
