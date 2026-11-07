import {
  growthByYear,
  growthFactor,
  simulateGrowth,
  type Compounding,
  type GrowthPoint,
  type GrowthYear,
} from "../../_shared/finance-p0-1/math";

export interface CompoundInput {
  principal: number;
  ratePct: number;
  months: number;
  compounding: Compounding;
  /** Regular deposit per deposit date; 0 for none. */
  deposit: number;
  /** Months between deposits (1, 3, 6 or 12). */
  depositEvery: number;
  depositAt: "start" | "end";
}

export interface CompoundResult {
  points: GrowthPoint[];
  years: GrowthYear[];
  finalValue: number;
  /** Starting principal plus every deposit. */
  invested: number;
  interest: number;
  /** Total of the regular deposits only. */
  deposits: number;
  /** What the starting principal alone grows to. */
  principalGrown: number;
}

export function compound(i: CompoundInput): CompoundResult {
  const points = simulateGrowth({
    principal: i.principal,
    ratePct: i.ratePct,
    months: i.months,
    compounding: i.compounding,
    deposit: i.deposit,
    depositEvery: i.depositEvery,
    depositAt: i.depositAt,
  });
  const last = points[points.length - 1];
  return {
    points,
    years: growthByYear(points),
    finalValue: last.balance,
    invested: last.deposited,
    interest: last.interest,
    deposits: last.deposited - i.principal,
    principalGrown: i.principal * growthFactor(i.ratePct, i.months / 12, i.compounding),
  };
}

/** The same inputs under every compounding frequency, for comparison. */
export function compareFrequencies(i: CompoundInput): { compounding: Compounding; finalValue: number }[] {
  const all: Compounding[] = ["annually", "semiannually", "quarterly", "monthly", "weekly", "daily", "continuous"];
  return all.map((compounding) => ({ compounding, finalValue: compound({ ...i, compounding }).finalValue }));
}
