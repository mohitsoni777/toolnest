/** Small, pure text helpers shared by the legal document builders. No React, no DOM. */

export interface CurrencyOption {
  value: string;
  label: string;
  /** Plural currency name used when an amount is spelled out in words. */
  words: string;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { value: "INR", label: "Indian Rupee (INR)", words: "Indian rupees" },
  { value: "USD", label: "US Dollar (USD)", words: "US dollars" },
  { value: "EUR", label: "Euro (EUR)", words: "euros" },
  { value: "GBP", label: "British Pound (GBP)", words: "pounds sterling" },
  { value: "AUD", label: "Australian Dollar (AUD)", words: "Australian dollars" },
  { value: "CAD", label: "Canadian Dollar (CAD)", words: "Canadian dollars" },
  { value: "SGD", label: "Singapore Dollar (SGD)", words: "Singapore dollars" },
  { value: "AED", label: "UAE Dirham (AED)", words: "UAE dirhams" },
  { value: "NZD", label: "New Zealand Dollar (NZD)", words: "New Zealand dollars" },
  { value: "ZAR", label: "South African Rand (ZAR)", words: "South African rand" },
];

/** "2026-10-05" -> "October 5, 2026". Empty input becomes a bracketed blank like "[Effective date]". */
export function longDate(iso: string, blankLabel = "Date"): string {
  const text = (iso ?? "").trim();
  if (!text) return `[${blankLabel}]`;
  const [y, m, d] = text.split("-").map(Number);
  if (!y || !m || !d) return text;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

/** The trimmed value, or a bracketed blank such as "[Client name]" that the user can fill in by hand. */
export function fill(value: string | null | undefined, label: string): string {
  const t = (value ?? "").trim();
  return t || `[${label}]`;
}

/** "1 year", "2 years". */
export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** Uppercase the first character: "the Client" -> "The Client". */
export function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Oxford-comma list: ["a","b","c"] -> "a, b, and c". */
export function joinList(items: string[], conjunction = "and"): string {
  if (items.length <= 1) return items.join("");
  if (items.length === 2) return `${items[0]} ${conjunction} ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, ${conjunction} ${items[items.length - 1]}`;
}

/** Non-empty trimmed lines with any leading bullet or number marker removed. */
export function splitLines(text: string): string[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•–]|\d+[.)])\s+/, "").trim())
    .filter(Boolean);
}

/** Lines from a textarea as list items, or one bracketed blank such as "[Deliverables]" when empty. */
export function linesOrBlank(text: string, blankLabel: string): string[] {
  const lines = splitLines(text);
  return lines.length ? lines : [`[${blankLabel}]`];
}

/** 12.5 -> "12.5%", 50 -> "50%". */
export function pct(n: number): string {
  return `${Number(n.toFixed(2))}%`;
}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function below1000(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(`${ONES[h]} hundred`);
  if (rest) {
    if (rest < 20) parts.push(ONES[rest]);
    else parts.push(TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${ONES[rest % 10]}` : ""));
  }
  return parts.join(" ");
}

function intlWords(n: number): string {
  const scales = ["", " thousand", " million", " billion", " trillion"];
  const groups: string[] = [];
  let rest = n;
  let i = 0;
  while (rest > 0) {
    const chunk = rest % 1000;
    if (chunk) groups.unshift(below1000(chunk) + scales[i]);
    rest = Math.floor(rest / 1000);
    i += 1;
  }
  return groups.join(" ");
}

function indianWords(n: number): string {
  if (n >= 1e7) {
    const head = indianWords(Math.floor(n / 1e7));
    const tail = n % 1e7;
    return `${head} crore${tail ? ` ${indianWords(tail)}` : ""}`;
  }
  const parts: string[] = [];
  const lakh = Math.floor(n / 1e5);
  const thousand = Math.floor((n % 1e5) / 1e3);
  const rest = n % 1e3;
  if (lakh) parts.push(`${below1000(lakh)} lakh`);
  if (thousand) parts.push(`${below1000(thousand)} thousand`);
  if (rest) parts.push(below1000(rest));
  return parts.join(" ");
}

/**
 * Spell out a whole number in English: 1250 -> "one thousand two hundred fifty".
 * "indian" uses lakh and crore. Returns "" for negatives, fractions or numbers above 999 trillion.
 */
export function numberToWords(n: number, system: "intl" | "indian" = "intl"): string {
  if (!Number.isInteger(n) || n < 0 || n >= 1e15) return "";
  if (n === 0) return "zero";
  return system === "indian" ? indianWords(n) : intlWords(n);
}

function groupDigits(n: number, currency: string): string {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  const decimals = Number.isInteger(n) ? 0 : 2;
  return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: 2 }).format(n);
}

/** "INR 5,00,000" or "USD 1,250.50". Invalid amounts become a blank. */
export function money(amount: number | null | undefined, currency: string, blankLabel = "Amount"): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return `[${blankLabel}]`;
  return `${currency} ${groupDigits(amount, currency)}`;
}

/** "INR 5,00,000 (five lakh Indian rupees)". Fractional amounts are shown in digits only. */
export function moneyWithWords(amount: number | null | undefined, currency: string, blankLabel = "Amount"): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return `[${blankLabel}]`;
  const base = money(amount, currency);
  const words = numberToWords(amount, currency === "INR" ? "indian" : "intl");
  if (!words) return base;
  const name = CURRENCY_OPTIONS.find((c) => c.value === currency)?.words ?? currency;
  return `${base} (${words} ${name})`;
}

/** "fifteen (15) days" - the style used for time limits in contracts. */
export function spell(n: number, unit: string): string {
  const words = numberToWords(n);
  const label = n === 1 ? unit : `${unit}s`;
  return words ? `${words} (${n}) ${label}` : `${n} ${label}`;
}

/** Add whole days to a yyyy-mm-dd date. Returns "" for invalid input. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = (iso ?? "").split("-").map(Number);
  if (!y || !m || !d) return "";
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
}

/** Whole days from `fromIso` to `toIso` (negative when `toIso` is earlier). NaN for invalid dates. */
export function daysBetween(fromIso: string, toIso: string): number {
  const a = parseIso(fromIso);
  const b = parseIso(toIso);
  if (a === null || b === null) return Number.NaN;
  return Math.round((b - a) / 86_400_000);
}

function parseIso(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso ?? "").trim());
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Add whole months to a yyyy-mm-dd date, keeping the day where possible (Jan 31 + 1 month = Feb 28 or 29). */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = (iso ?? "").split("-").map(Number);
  if (!y || !m || !d || !Number.isFinite(months)) return "";
  const target = m - 1 + Math.trunc(months);
  const lastDay = new Date(Date.UTC(y, target + 1, 0)).getUTCDate();
  const t = new Date(Date.UTC(y, target, Math.min(d, lastDay)));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
}

/**
 * Removes trailing sentence punctuation so the caller can add its own full stop:
 * "Monday to Friday." and "6:00 p.m." both end up with exactly one period after the caller adds ".".
 */
export function trimStop(text: string): string {
  return (text ?? "").trim().replace(/[.!?]+$/, "");
}
