import { deflate, inflate } from "../../_shared/finance-p0-1/math";

export type InflationMode = "future" | "power" | "rate";

export interface InflationPoint {
  /** Years from the start. */
  t: number;
  /** What `amount` costs at time t, with prices growing at the rate. */
  cost: number;
  /** What `amount` is worth at time t in today's money. */
  power: number;
  /** Total price change since the start, percent. */
  cumulativePct: number;
}

/** Time points 0, 1, 2 … whole years, then the exact end when it is not a whole number. */
export function timePoints(years: number): number[] {
  if (!(years > 0)) return [0];
  const pts: number[] = [];
  for (let t = 0; t < years - 1e-9; t++) pts.push(t);
  pts.push(years);
  return pts;
}

export function inflationPath(amount: number, ratePct: number, years: number): InflationPoint[] {
  return timePoints(years).map((t) => ({
    t,
    cost: inflate(amount, ratePct, t),
    power: deflate(amount, ratePct, t),
    cumulativePct: ((1 + ratePct / 100) ** t - 1) * 100,
  }));
}

/** Percentage of today's buying power lost after `years`. Negative when prices fall. */
export function powerLossPct(ratePct: number, years: number): number {
  return (1 - 1 / (1 + ratePct / 100) ** years) * 100;
}
