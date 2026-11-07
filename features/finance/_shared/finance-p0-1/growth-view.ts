import { formatNumber } from "@/lib/format";
import type { GrowthPoint, GrowthYear } from "./math";

/**
 * Points and labels for a growth line chart: every month for periods up to two years,
 * year-end snapshots after that (with a fractional label for a partial last year).
 */
export function growthChart(points: GrowthPoint[], years: GrowthYear[], months: number): { points: GrowthPoint[]; labels: string[] } {
  if (months <= 24) {
    return { points, labels: points.map((p, i) => (i === 0 ? "Start" : `M${p.month}`)) };
  }
  const last = points.length - 1;
  const chosen = [points[0], ...years.map((y) => points[Math.min(y.year * 12, last)])];
  return {
    points: chosen,
    labels: chosen.map((p, i) => (i === 0 ? "Start" : p.month % 12 === 0 ? `Y${p.month / 12}` : `Y${formatNumber(p.month / 12, { decimals: 1 })}`)),
  };
}
