import { effectiveRateFromPayments, simulateLoan, type LoanPlan, type LoanResult } from "../../_shared/real-estate-p0-1/loan";

export interface EmiProInput {
  principal: number;
  annualRatePct: number;
  months: number;
  /** One-time prepayment and the month (counted from the first EMI) after which it is paid. */
  lumpSum: number;
  lumpMonth: number;
  /** Prepayment made at the end of every 12th month. */
  yearlyPrepay: number;
  /** Extra paid with every EMI. */
  extraMonthly: number;
  /** What a one-time or yearly prepayment does: shorten the loan or lower the EMI. */
  prepayMode: "tenure" | "emi";
  /** Yearly increase of the EMI, in percent. */
  stepUpPct: number;
  processingFeePct: number;
  otherCharges: number;
}

export interface EmiProAnalysis {
  emi: number;
  /** The loan exactly as quoted: fixed EMI, no prepayments. */
  plain: LoanResult;
  /** The loan with the prepayments and step-up applied. */
  plan: LoanResult;
  hasPlan: boolean;
  interestSaved: number;
  monthsSaved: number;
  fees: number;
  /** Interest plus upfront fees. */
  costOfBorrowing: number;
  /** Yearly rate including fees (compounded monthly), or null when it cannot be solved. */
  effectiveRatePct: number | null;
  /** Largest regular EMI in the schedule, which is higher than the first one under a step-up plan. */
  highestEmi: number;
}

export function buildPlan(i: EmiProInput): LoanPlan {
  return {
    principal: i.principal,
    annualRatePct: i.annualRatePct,
    months: i.months,
    extraMonthly: i.extraMonthly,
    yearlyPrepay: i.yearlyPrepay,
    lumpSums: i.lumpSum > 0 ? [{ month: i.lumpMonth, amount: i.lumpSum }] : [],
    stepUpPct: i.stepUpPct,
    prepayMode: i.prepayMode,
  };
}

export function analyzeEmiPro(i: EmiProInput): EmiProAnalysis {
  const months = Math.round(i.months);
  const plain = simulateLoan({ principal: i.principal, annualRatePct: i.annualRatePct, months });
  const hasPlan = i.lumpSum > 0 || i.yearlyPrepay > 0 || i.extraMonthly > 0 || i.stepUpPct > 0;
  const plan = hasPlan ? simulateLoan(buildPlan({ ...i, months })) : plain;
  const fees = i.principal * (Math.max(0, i.processingFeePct) / 100) + Math.max(0, i.otherCharges);
  const payments = plan.rows.map((r) => r.installment + r.extra);
  return {
    emi: plain.emi,
    plain,
    plan,
    hasPlan,
    interestSaved: plain.totalInterest - plan.totalInterest,
    monthsSaved: plain.months - plan.months,
    fees,
    costOfBorrowing: plan.totalInterest + fees,
    effectiveRatePct: fees > 0 ? effectiveRateFromPayments(i.principal - fees, payments) : i.annualRatePct,
    highestEmi: plan.rows.reduce((m, r) => Math.max(m, r.installment), 0),
  };
}
