import { inflate, monthlyRate, requiredMonthlyDeposit, simulateGrowth, type GrowthPoint } from "../../_shared/finance-p0-1/math";

export interface GoalInput {
  /** Goal in today's money. */
  goal: number;
  /** Yearly inflation applied to the goal, percent (0 for none). */
  inflationPct: number;
  current: number;
  /** Yearly interest on the savings, percent, compounded monthly. */
  ratePct: number;
  /** Deposits at the start of the month instead of the end. */
  atStart: boolean;
}

/** The goal in the money of month `m` (rises with inflation). */
export function goalAtMonth(i: Pick<GoalInput, "goal" | "inflationPct">, months: number): number {
  return inflate(i.goal, i.inflationPct, months / 12);
}

export interface DepositPlan {
  /** Level monthly deposit; 0 when the current savings alone are enough. */
  deposit: number;
  target: number;
  /** True when current savings grown at the rate already reach the target. */
  alreadyThere: boolean;
  /** Current savings grown to the end of the period. */
  currentGrown: number;
  points: GrowthPoint[];
}

/** Level monthly deposit that reaches the (inflation-adjusted) goal after `months`. */
export function planDeposit(i: GoalInput, months: number): DepositPlan {
  const rate = monthlyRate(i.ratePct, "monthly");
  const target = goalAtMonth(i, months);
  const raw = requiredMonthlyDeposit(target, i.current, rate, months, i.atStart);
  const deposit = Math.max(0, raw);
  const points = simulateGrowth({
    principal: i.current,
    ratePct: i.ratePct,
    months,
    compounding: "monthly",
    deposit,
    depositEvery: 1,
    depositAt: i.atStart ? "start" : "end",
  });
  return { deposit, target, alreadyThere: raw <= 0, currentGrown: i.current * (1 + rate) ** months, points };
}

/**
 * Whole months until `deposit` a month plus current savings reach the goal, with the goal rising by inflation.
 * Null when it takes more than `maxMonths`.
 */
export function monthsToGoal(i: GoalInput, deposit: number, maxMonths = 1200): number | null {
  const rate = monthlyRate(i.ratePct, "monthly");
  let balance = i.current;
  if (balance >= i.goal) return 0;
  for (let m = 1; m <= maxMonths; m++) {
    if (i.atStart) balance += deposit;
    balance *= 1 + rate;
    if (!i.atStart) balance += deposit;
    if (balance >= goalAtMonth(i, m) - 1e-9) return m;
  }
  return null;
}
