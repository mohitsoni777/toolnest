import { deflate, growthByYear, simulateGrowth, type GrowthPoint, type GrowthYear } from "../../_shared/finance-p0-1/math";

export interface SipInput {
  /** First-year monthly installment. */
  monthly: number;
  /** Expected annual return, percent; compounded monthly at rate / 12. */
  ratePct: number;
  months: number;
  /** Yearly increase of the installment, percent. */
  stepUpPct: number;
  /** Amount invested at the start in addition to the installments. */
  lump: number;
  /** Expected inflation, percent; 0 to skip the real-value figure. */
  inflationPct: number;
}

export interface SipResult {
  points: GrowthPoint[];
  years: GrowthYear[];
  futureValue: number;
  invested: number;
  returns: number;
  /** Future value in today's money (equals futureValue without inflation). */
  realValue: number;
  /** Installment paid in the final year. */
  lastMonthly: number;
}

/**
 * SIP future value with monthly compounding and installments at the start of each month:
 * FV = P × ((1 + i)^n − 1) / i × (1 + i), i = annual rate / 12. Step-up and lump sum are added on top.
 */
export function sip(i: SipInput): SipResult {
  const points = simulateGrowth({
    principal: i.lump,
    ratePct: i.ratePct,
    months: i.months,
    compounding: "monthly",
    deposit: i.monthly,
    depositEvery: 1,
    depositAt: "start",
    stepUpPct: i.stepUpPct,
  });
  const last = points[points.length - 1];
  const lastYearIndex = Math.max(0, Math.floor((i.months - 1) / 12));
  return {
    points,
    years: growthByYear(points),
    futureValue: last.balance,
    invested: last.deposited,
    returns: last.interest,
    realValue: i.inflationPct > 0 ? deflate(last.balance, i.inflationPct, i.months / 12) : last.balance,
    lastMonthly: i.monthly * (1 + i.stepUpPct / 100) ** lastYearIndex,
  };
}

/** Closed-form SIP value without step-up or lump sum, for cross-checking. */
export function sipClosedForm(monthly: number, ratePct: number, months: number): number {
  const i = ratePct / 12 / 100;
  if (i === 0) return monthly * months;
  return monthly * (((1 + i) ** months - 1) / i) * (1 + i);
}
