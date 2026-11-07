/** Small formatting and date helpers shared by the real estate tools. Pure, server-safe. */
import { formatCurrency, formatNumber, formatPercent } from "../../../../lib/format";

/** Whole-unit money, e.g. money(1234567, "INR") -> "₹12,34,567". */
export function money(n: number, currency: string, decimals = 0): string {
  return formatCurrency(n, currency, { decimals });
}

/** Compact money for tight spaces, e.g. "$1.2M" or "₹1.5Cr". */
export function moneyCompact(n: number, currency: string): string {
  return formatCurrency(n, currency, { decimals: 2, compact: true });
}

export function pct(n: number, decimals = 1): string {
  return formatPercent(n, decimals);
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** 75 -> "6 years 3 months", 12 -> "1 year", 7 -> "7 months". */
export function yearsMonths(totalMonths: number): string {
  const m = Math.max(0, Math.round(totalMonths));
  const y = Math.floor(m / 12);
  const rest = m % 12;
  if (y === 0) return plural(rest, "month");
  return rest === 0 ? plural(y, "year") : `${plural(y, "year")} ${plural(rest, "month")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Adds whole months to a yyyy-mm-dd date (day is clamped to the target month). Returns yyyy-mm-dd, or "" when invalid. */
export function addMonths(iso: string, months: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return "";
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  if (mo < 0 || mo > 11 || d < 1 || d > 31) return "";
  const idx = y * 12 + mo + Math.round(months);
  const ny = Math.floor(idx / 12);
  const nm = idx - ny * 12;
  const lastDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const pad = (x: number, w = 2) => String(x).padStart(w, "0");
  return `${pad(ny, 4)}-${pad(nm + 1)}-${pad(Math.min(d, lastDay))}`;
}

/** "2046-03-15" -> "Mar 2046". */
export function monthYear(iso: string): string {
  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(iso);
  if (!m) return "";
  return `${MONTHS[Number(m[2]) - 1] ?? ""} ${m[1]}`;
}

/** "2046-03-15" -> "15 Mar 2046". */
export function shortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return "";
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? ""} ${m[1]}`;
}

/**
 * A quantity with up to 8 significant digits and no exponent, so tiny conversion results
 * such as 0.0000229568 acres still read correctly.
 */
export function formatQuantity(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "0";
  return new Intl.NumberFormat("en-US", { maximumSignificantDigits: 8 }).format(n);
}

/** Plain number with thousands separators. */
export function num2(n: number, decimals = 2): string {
  return formatNumber(n, { decimals });
}

/** Clamp a number into a range. */
export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
