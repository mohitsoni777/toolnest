/**
 * Cyber-fraud recovery plan for India.
 * Rules used (verify before relying on them; they change):
 *  - RBI circular "Customer Protection – Limiting Liability of Customers in Unauthorised
 *    Electronic Banking Transactions" (RBI/2017-18/15, 6 July 2017): zero liability if a
 *    third-party breach is reported within 3 working days; limited liability for 4–7 working
 *    days; shadow credit within 10 working days; complaint resolved within 90 days.
 *  - Reserve Bank – Integrated Ombudsman Scheme, 2021: complain at cms.rbi.org.in if the bank
 *    does not reply within 30 days or rejects the complaint.
 *  - MHA standard operating procedure for CFCFRMS (reported January 2026): disputed amounts
 *    below ₹50,000 can be refunded without a court order once the money trail is verified.
 */

export type FraudType = "upi" | "card" | "netbanking" | "investment" | "job" | "loan-app" | "digital-arrest" | "sim-swap" | "other";
export type AccountType = "basic" | "savings" | "current";

export const SOP_NO_COURT_LIMIT = 50000;

/** Maximum customer liability for reports made on working day 4–7 (RBI 2017, Table 1). */
export function liabilityCap(account: AccountType, creditLimitAbove5L = false): number {
  if (account === "basic") return 5000;
  if (account === "current" || creditLimitAbove5L) return 25000;
  return 10000;
}

const isWeekend = (d: Date) => d.getUTCDay() === 0 || d.getUTCDay() === 6;

export function parseDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Add n working days (Mon–Fri; bank holidays are not known, so this is an estimate). */
export function addWorkingDays(start: Date, n: number): Date {
  const d = new Date(start.getTime());
  let left = n;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (!isWeekend(d)) left--;
  }
  return d;
}

/** Working days from a (exclusive) to b (inclusive). */
export function workingDaysBetween(a: Date, b: Date): number {
  if (b <= a) return 0;
  let n = 0;
  const d = new Date(a.getTime());
  while (d < b) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (!isWeekend(d)) n++;
  }
  return n;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d.getTime());
  x.setUTCDate(x.getUTCDate() + n);
  return x;
}

export interface CaseInput {
  type: FraudType;
  /** You entered the PIN/OTP or sent the money yourself because you were tricked. */
  youApproved: boolean;
  fraudDate: string;
  today: string;
  /** Date you told the bank, "" if not yet. */
  bankReportDate: string;
  amount: number;
  account: AccountType;
  creditAbove5L: boolean;
}

export type LiabilityResult =
  | { kind: "zero"; reportBy: Date }
  | { kind: "limited"; cap: number; payable: number }
  | { kind: "bank-policy" }
  | { kind: "not-covered" }
  | { kind: "pending"; reportBy: Date; daysLeft: number };

export interface CaseResult {
  daysSince: number;
  workingDaysToReport: number | null;
  liability: LiabilityResult;
  /** SOP path: below ₹50,000 can be refunded without a court order. */
  sopNoCourt: boolean;
  zeroBy: Date | null;
  shadowCreditBy: Date | null;
  ombudsmanFrom: Date | null;
  bankResolveBy: Date | null;
  urgent: boolean;
  error?: string;
}

export const ELECTRONIC: FraudType[] = ["upi", "card", "netbanking", "sim-swap"];

export function analyse(c: CaseInput): CaseResult {
  const fraud = parseDate(c.fraudDate);
  const today = parseDate(c.today);
  const blank: CaseResult = {
    daysSince: 0, workingDaysToReport: null, liability: { kind: "not-covered" }, sopNoCourt: false,
    zeroBy: null, shadowCreditBy: null, ombudsmanFrom: null, bankResolveBy: null, urgent: false,
  };
  if (!fraud || !today) return { ...blank, error: "Enter the date of the fraud." };
  if (fraud > today) return { ...blank, error: "The fraud date cannot be in the future." };
  if (!(c.amount > 0)) return { ...blank, error: "Enter the amount you lost." };

  const reported = c.bankReportDate ? parseDate(c.bankReportDate) : null;
  if (c.bankReportDate && !reported) return { ...blank, error: "Check the date you told the bank." };
  if (reported && reported < fraud) return { ...blank, error: "The bank report date cannot be before the fraud." };

  const daysSince = Math.round((today.getTime() - fraud.getTime()) / 86400000);
  const zeroBy = addWorkingDays(fraud, 3);
  const electronic = ELECTRONIC.includes(c.type) && !c.youApproved;

  let liability: LiabilityResult;
  let workingDaysToReport: number | null = null;
  if (!electronic) {
    liability = { kind: "not-covered" };
  } else if (!reported) {
    const used = workingDaysBetween(fraud, today);
    liability = used <= 3 ? { kind: "pending", reportBy: zeroBy, daysLeft: 3 - used } : used <= 7
      ? { kind: "limited", cap: liabilityCap(c.account, c.creditAbove5L), payable: Math.min(c.amount, liabilityCap(c.account, c.creditAbove5L)) }
      : { kind: "bank-policy" };
  } else {
    workingDaysToReport = workingDaysBetween(fraud, reported);
    const cap = liabilityCap(c.account, c.creditAbove5L);
    liability = workingDaysToReport <= 3 ? { kind: "zero", reportBy: zeroBy }
      : workingDaysToReport <= 7 ? { kind: "limited", cap, payable: Math.min(c.amount, cap) }
      : { kind: "bank-policy" };
  }

  return {
    daysSince,
    workingDaysToReport,
    liability,
    sopNoCourt: c.amount < SOP_NO_COURT_LIMIT,
    zeroBy: electronic ? zeroBy : null,
    shadowCreditBy: electronic && reported ? addWorkingDays(reported, 10) : null,
    ombudsmanFrom: reported ? addDays(reported, 30) : null,
    bankResolveBy: electronic && reported ? addDays(reported, 90) : null,
    urgent: daysSince <= 1,
  };
}
