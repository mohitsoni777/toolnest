/** Turns a loan schedule into table columns and rows for the calculators. Pure, no React. */
import { addMonths, monthYear } from "./format";
import { byYear, type ScheduleRow } from "./loan";

export interface ScheduleTable {
  columns: string[];
  rows: string[][];
}

export interface ScheduleTableOptions {
  rows: ScheduleRow[];
  /** One row per month instead of one per year. */
  monthly: boolean;
  /** Formats a money amount for display. */
  fmt: (n: number) => string;
  /** yyyy-mm-dd of the first installment; adds calendar months when given. */
  startISO?: string;
}

export function scheduleTable({ rows, monthly, fmt, startISO }: ScheduleTableOptions): ScheduleTable {
  const hasExtra = rows.some((r) => r.extra > 0);
  const dated = Boolean(startISO && addMonths(startISO, 0));

  if (monthly) {
    const columns = ["Month", ...(dated ? ["Date"] : []), "Installment", "Principal", "Interest", ...(hasExtra ? ["Prepayment"] : []), "Balance"];
    return {
      columns,
      rows: rows.map((r) => [
        String(r.month),
        ...(dated ? [monthYear(addMonths(startISO as string, r.month - 1))] : []),
        fmt(r.installment),
        fmt(r.principal),
        fmt(r.interest),
        ...(hasExtra ? [fmt(r.extra)] : []),
        fmt(r.balance),
      ]),
    };
  }

  const years = byYear(rows);
  const columns = ["Year", ...(dated ? ["Ends"] : []), "Total paid", "Principal", "Interest", ...(hasExtra ? ["Prepayment"] : []), "Balance"];
  return {
    columns,
    rows: years.map((y) => {
      const lastMonth = Math.min(rows.length, y.year * 12);
      return [
        String(y.year),
        ...(dated ? [monthYear(addMonths(startISO as string, lastMonth - 1))] : []),
        fmt(y.paid),
        fmt(y.principal),
        fmt(y.interest),
        ...(hasExtra ? [fmt(y.extra)] : []),
        fmt(y.balance),
      ];
    }),
  };
}

/** Payoff month, e.g. "Mar 2046", for a schedule that starts on `startISO`. Empty when no valid start date. */
export function payoffLabel(startISO: string | undefined, totalMonths: number): string {
  if (!startISO || totalMonths < 1) return "";
  return monthYear(addMonths(startISO, totalMonths - 1));
}
