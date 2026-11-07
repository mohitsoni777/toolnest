import { aprFromPayments, loanSchedule, type LoanSchedule } from "../../_shared/finance-p0-1/math";

export type FeeUnit = "pct" | "flat";

/** Upfront fee in money: a percentage of the loan or a flat amount. */
export function feeAmount(loan: number, fee: number, unit: FeeUnit): number {
  return unit === "pct" ? (loan * fee) / 100 : fee;
}

export interface LoanInput {
  amount: number;
  ratePct: number;
  months: number;
  /** Fee paid upfront or deducted from the proceeds. */
  fee: number;
  extraMonthly: number;
}

export interface LoanSummary {
  /** The schedule without extra payments. */
  scheduled: LoanSchedule;
  /** The schedule actually followed (with extra payments when given). */
  plan: LoanSchedule;
  /** Interest paid in `plan`. */
  interest: number;
  /** Principal + interest paid in `plan` (fees excluded). */
  repaid: number;
  /** Interest plus fee. */
  cost: number;
  /** APR including the fee, percent. Equals the interest rate when there is no fee. */
  apr: number;
  monthsSaved: number;
  interestSaved: number;
}

export function summarizeLoan(i: LoanInput): LoanSummary {
  const scheduled = loanSchedule({ principal: i.amount, annualRatePct: i.ratePct, months: i.months });
  const plan = i.extraMonthly > 0 ? loanSchedule({ principal: i.amount, annualRatePct: i.ratePct, months: i.months, extraMonthly: i.extraMonthly }) : scheduled;
  const interest = plan.totalInterest;
  return {
    scheduled,
    plan,
    interest,
    repaid: i.amount + interest,
    cost: interest + i.fee,
    apr: aprFromPayments(i.amount - i.fee, plan.rows.map((r) => r.payment)),
    monthsSaved: scheduled.rows.length - plan.rows.length,
    interestSaved: scheduled.totalInterest - interest,
  };
}
