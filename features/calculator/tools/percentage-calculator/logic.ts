/** Percentage formulas. Multiply before dividing so results like 15% of 200 stay exact (30, not 30.000000000000004). */

export type PercentMode = "of" | "whatPct" | "change" | "increase" | "decrease" | "difference" | "whole" | "reverse";

/** X% of Y. */
export function percentOf(pct: number, total: number): number {
  return (pct * total) / 100;
}

/** X is what percent of Y. */
export function whatPercent(part: number, whole: number): number {
  if (whole === 0) throw new Error("Y can't be zero: a percentage of zero is undefined.");
  return (part / whole) * 100;
}

/** Percentage change from `from` to `to`. Positive is an increase. The sign follows the direction even when `from` is negative. */
export function percentChange(from: number, to: number): number {
  if (from === 0) throw new Error("The old value can't be zero: a percentage change from zero is undefined.");
  return ((to - from) / Math.abs(from)) * 100;
}

/** value increased by pct percent. */
export function increaseBy(value: number, pct: number): number {
  return value + (value * pct) / 100;
}

/** value decreased by pct percent. */
export function decreaseBy(value: number, pct: number): number {
  return value - (value * pct) / 100;
}

/** Symmetric percentage difference: |a - b| divided by the average of the two sizes. */
export function percentDifference(a: number, b: number): number {
  const mean = (Math.abs(a) + Math.abs(b)) / 2;
  if (mean === 0) throw new Error("Both numbers are zero, so there is no percentage difference to calculate.");
  return (Math.abs(a - b) / mean) * 100;
}

/** If `part` is pct% of a number, that number. */
export function wholeFromPart(part: number, pct: number): number {
  if (pct === 0) throw new Error("The percentage can't be zero: no number is 0% of anything but zero.");
  return (part * 100) / pct;
}

/** The value before it was increased or decreased by pct percent to reach `final`. */
export function originalBeforeChange(final: number, pct: number, direction: "increase" | "decrease"): number {
  const factor = direction === "increase" ? 100 + pct : 100 - pct;
  if (factor === 0) throw new Error("A 100% decrease always ends at zero, so the original value can't be recovered.");
  return (final * 100) / factor;
}
