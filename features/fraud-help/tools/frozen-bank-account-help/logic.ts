/**
 * Bank account frozen because of a cyber-fraud complaint (India).
 * Based on the MHA standard operating procedure for CFCFRMS as reported in January 2026:
 *  - the hold should cover only the disputed amount, not the whole account;
 *  - if no court or restoration order is received within 90 days, the bank should lift the hold.
 * Release through court: application to the Magistrate under section 503 of the Bharatiya
 * Nagarik Suraksha Sanhita, 2023 (earlier section 457 CrPC).
 */

export type Scope = "amount" | "whole" | "unknown";
export type Source = "sale" | "p2p-crypto" | "salary-family" | "unknown";

export const HOLD_DAYS = 90;

export function parseDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export const fmtDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export interface FreezeInput {
  frozenDate: string;
  today: string;
  scope: Scope;
  /** Disputed (lien) amount, ₹; 0 if unknown. */
  lien: number;
  /** Money in the account, ₹; 0 if unknown. */
  balance: number;
  courtOrder: boolean;
}

export type Stage = "early" | "waiting" | "ninety-passed" | "court";

export interface FreezeResult {
  daysFrozen: number;
  ninetyOn: Date;
  daysLeft: number;
  stage: Stage;
  /** Money that should be usable if only the lien amount is held. */
  shouldBeFree: number | null;
  wholeAccountIssue: boolean;
  error?: string;
}

export function analyse(f: FreezeInput): FreezeResult {
  const frozen = parseDate(f.frozenDate);
  const today = parseDate(f.today);
  const empty: FreezeResult = { daysFrozen: 0, ninetyOn: new Date(0), daysLeft: 0, stage: "early", shouldBeFree: null, wholeAccountIssue: false };
  if (!frozen || !today) return { ...empty, error: "Enter the date your account was frozen." };
  if (frozen > today) return { ...empty, error: "The freeze date cannot be in the future." };
  if (f.lien < 0 || f.balance < 0) return { ...empty, error: "Amounts cannot be negative." };

  const daysFrozen = Math.round((today.getTime() - frozen.getTime()) / 86400000);
  const ninetyOn = new Date(frozen.getTime() + HOLD_DAYS * 86400000);
  const daysLeft = Math.max(0, HOLD_DAYS - daysFrozen);
  const stage: Stage = f.courtOrder ? "court" : daysFrozen >= HOLD_DAYS ? "ninety-passed" : daysFrozen <= 7 ? "early" : "waiting";
  const shouldBeFree = f.lien > 0 && f.balance > 0 ? Math.max(0, f.balance - f.lien) : null;
  return { daysFrozen, ninetyOn, daysLeft, stage, shouldBeFree, wholeAccountIssue: f.scope === "whole" && f.lien > 0 };
}
