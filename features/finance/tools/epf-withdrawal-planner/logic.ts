/**
 * EPF partial-withdrawal rules under the Employees' Provident Fund Scheme, 2026
 * (in force from 29 June 2026, replacing the EPF Scheme, 1952).
 *
 * Sources (news reports of the notified scheme, July 2026). Verify with EPFO before applying:
 *  - Upstox, "EPF scheme 2026: 6 reasons for partial withdrawals" (updated 8 Jul 2026)
 *  - NewKerala / Zee Business reports on the notification
 * Keep every rule in this file so it can be corrected in one place.
 */

export type Reason = "illness" | "education" | "marriage" | "housing" | "special" | "exit";

export interface ReasonRule {
  reason: Reason;
  /** Minimum total EPF membership in months (null = no minimum). */
  minMonths: number | null;
  /** Share of the eligible balance that may be withdrawn (1 = 100%). */
  maxShare: number;
  /** How many times allowed (null = no fixed limit reported). */
  limit: number | null;
  /** What the limit counts over. */
  limitPer: "membership" | "financial-year" | null;
}

export const RULES: Record<Reason, ReasonRule> = {
  illness: { reason: "illness", minMonths: 12, maxShare: 1, limit: null, limitPer: null },
  education: { reason: "education", minMonths: 12, maxShare: 1, limit: 10, limitPer: "membership" },
  marriage: { reason: "marriage", minMonths: 12, maxShare: 1, limit: 5, limitPer: "membership" },
  housing: { reason: "housing", minMonths: 12, maxShare: 1, limit: 5, limitPer: "membership" },
  special: { reason: "special", minMonths: 12, maxShare: 1, limit: 2, limitPer: "financial-year" },
  exit: { reason: "exit", minMonths: null, maxShare: 1, limit: null, limitPer: null },
};

/** Share of the total balance that must always stay in the account. */
export const MIN_BALANCE_SHARE = 0.25;
/** Smallest partial withdrawal the scheme allows (₹). */
export const MIN_WITHDRAWAL = 1000;
/** Date the 2026 scheme started; withdrawal counts restart from here. */
export const SCHEME_START = "2026-06-29";

export interface PlanInput {
  /** Total EPF balance (employee + employer share + interest), ₹. */
  balance: number;
  /** Total EPF membership in months (all jobs, after transfers). */
  months: number;
  reason: Reason;
  /** Withdrawals already made for this reason since 29 June 2026 (for "special": in this financial year). */
  used: number;
  /** Amount the member needs, ₹. 0 = just show the maximum. */
  need: number;
  /** Still working in an EPF-covered job. */
  employed: boolean;
  /** Years until retirement (58), for the cost of withdrawing. */
  yearsToRetire: number;
  /** EPF interest rate, % a year. */
  rate: number;
}

export type Problem =
  | { code: "balance" }
  | { code: "months"; need: number; have: number }
  | { code: "exit-employed" }
  | { code: "limit"; limit: number; per: "membership" | "financial-year" }
  | { code: "min-withdrawal"; eligible: number };

export interface Plan {
  rule: ReasonRule;
  minBalance: number;
  eligibleBalance: number;
  maxWithdrawal: number;
  /** What the member should apply for: min(need, max), or max when need is 0. */
  suggested: number;
  /** Part of the need that EPF cannot cover. */
  shortfall: number;
  timesLeft: number | null;
  /** Future value at retirement of the suggested amount if it had stayed in EPF. */
  retirementCost: number;
  balanceAfter: number;
  allowed: boolean;
  problems: Problem[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function futureValue(amount: number, ratePct: number, years: number): number {
  if (amount <= 0 || years <= 0) return Math.max(0, amount);
  return amount * Math.pow(1 + ratePct / 100, years);
}

export function plan(input: PlanInput): Plan {
  const rule = RULES[input.reason];
  const balance = Math.max(0, input.balance);
  const minBalance = r2(balance * MIN_BALANCE_SHARE);
  const eligibleBalance = r2(balance - minBalance);
  const maxWithdrawal = r2(eligibleBalance * rule.maxShare);
  const problems: Problem[] = [];

  if (balance <= 0) problems.push({ code: "balance" });
  if (input.reason === "exit" && input.employed) problems.push({ code: "exit-employed" });
  if (rule.minMonths !== null && input.months < rule.minMonths) {
    problems.push({ code: "months", need: rule.minMonths, have: Math.max(0, input.months) });
  }
  const used = Math.max(0, Math.floor(input.used));
  const timesLeft = rule.limit === null ? null : Math.max(0, rule.limit - used);
  if (rule.limit !== null && timesLeft === 0) problems.push({ code: "limit", limit: rule.limit, per: rule.limitPer! });
  if (balance > 0 && maxWithdrawal < MIN_WITHDRAWAL) problems.push({ code: "min-withdrawal", eligible: maxWithdrawal });

  const allowed = problems.length === 0;
  const need = Math.max(0, input.need);
  const suggested = allowed ? (need > 0 ? Math.min(need, maxWithdrawal) : maxWithdrawal) : 0;
  const shortfall = need > 0 ? r2(Math.max(0, need - suggested)) : 0;

  return {
    rule,
    minBalance,
    eligibleBalance,
    maxWithdrawal,
    suggested: r2(suggested),
    shortfall,
    timesLeft,
    retirementCost: r2(futureValue(suggested, input.rate, input.yearsToRetire)),
    balanceAfter: r2(balance - suggested),
    allowed,
    problems,
  };
}

/** Year-by-year EPF balance with and without the withdrawal (no new contributions). */
export function growth(balance: number, withdrawn: number, ratePct: number, years: number) {
  const out: { year: number; without: number; with: number }[] = [];
  const n = Math.max(0, Math.min(60, Math.round(years)));
  for (let y = 0; y <= n; y++) {
    out.push({
      year: y,
      without: r2(futureValue(balance, ratePct, y)),
      with: r2(futureValue(balance - withdrawn, ratePct, y)),
    });
  }
  return out;
}
