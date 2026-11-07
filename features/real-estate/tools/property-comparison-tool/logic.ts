/** A row from the comparison table. Cells may be numbers, numeric strings, null or "". */
export type RawRow = Record<string, unknown>;

export function toNumberOrNull(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.replace(/[,\s]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export interface PropertyMetrics {
  /** Price per sq ft, or null when price or area is missing. */
  pricePerSqft: number | null;
  /** Annual rent ÷ price in percent, or null when there is no rent. */
  grossYieldPct: number | null;
  /** Gross yield plus expected price growth, in percent a year. Null when neither is entered. */
  totalReturnPct: number | null;
  /** Location score on the 1 to 10 scale, or null. */
  locationScore: number | null;
}

export function propertyMetrics(row: RawRow): PropertyMetrics {
  const price = toNumberOrNull(row.price);
  const area = toNumberOrNull(row.area);
  const rent = toNumberOrNull(row.rent);
  const growth = toNumberOrNull(row.growth);
  const loc = toNumberOrNull(row.locScore);
  const grossYieldPct = price !== null && price > 0 && rent !== null && rent > 0 ? ((rent * 12) / price) * 100 : null;
  return {
    pricePerSqft: price !== null && price > 0 && area !== null && area > 0 ? price / area : null,
    grossYieldPct,
    totalReturnPct: grossYieldPct === null && growth === null ? null : (grossYieldPct ?? 0) + (growth ?? 0),
    locationScore: loc !== null ? Math.min(10, Math.max(1, loc)) : null,
  };
}

export interface Weights {
  price: number;
  returns: number;
  location: number;
}

export const DEFAULT_WEIGHTS: Weights = { price: 40, returns: 30, location: 30 };

/** Location score used when a property has none, so a blank cell neither helps nor hurts much. */
export const NEUTRAL_LOCATION = 5;

export interface Ranked {
  id: string;
  name: string;
  /** Weighted score from 0 to 100. */
  score: number;
  /** 1 is best. Equal scores share a rank. */
  rank: number;
  /** Each criterion on a 0 to 1 scale; null when that criterion was not used. */
  priceScore: number | null;
  returnScore: number | null;
  locationScore: number | null;
  metrics: PropertyMetrics;
}

function scale(values: number[], v: number, higherIsBetter: boolean): { spread: boolean; score: number } {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  if (hi - lo < 1e-12) return { spread: false, score: 1 };
  const s = (v - lo) / (hi - lo);
  return { spread: true, score: higherIsBetter ? s : 1 - s };
}

/**
 * Scores properties that have a price and an area. Price is price per sq ft (lower is better), returns are
 * gross yield plus price growth (higher is better) and location is the 1 to 10 score. Each is put on a 0 to 1
 * scale across the list, so scores only compare the properties you entered. A criterion on which every
 * property is equal carries no information and is left out of the weighted average.
 */
export function rankProperties(rows: { id: string; name: string; raw: RawRow }[], w: Weights): Ranked[] {
  const items = rows
    .map((r) => ({ ...r, m: propertyMetrics(r.raw) }))
    .filter((r): r is typeof r & { m: PropertyMetrics & { pricePerSqft: number } } => r.m.pricePerSqft !== null);
  if (items.length < 2) return [];
  if (!(w.price + w.returns + w.location > 0)) return [];

  const ppsf = items.map((r) => r.m.pricePerSqft);
  const ret = items.map((r) => r.m.totalReturnPct ?? 0);
  const loc = items.map((r) => (r.m.locationScore ?? NEUTRAL_LOCATION) / 10);

  const scored = items.map((r, i) => {
    const p = scale(ppsf, r.m.pricePerSqft, false);
    const t = scale(ret, ret[i], true);
    const l = scale(loc, loc[i], true);
    const parts: { w: number; s: number }[] = [];
    if (p.spread) parts.push({ w: w.price, s: p.score });
    if (t.spread) parts.push({ w: w.returns, s: t.score });
    if (l.spread) parts.push({ w: w.location, s: l.score });
    const totalW = parts.reduce((sum, x) => sum + x.w, 0);
    // With no spread on any weighted criterion, every property is equal.
    const score = totalW > 0 ? (parts.reduce((sum, x) => sum + x.w * x.s, 0) / totalW) * 100 : 50;
    return {
      id: r.id,
      name: r.name,
      score,
      priceScore: p.spread ? p.score : null,
      returnScore: t.spread ? t.score : null,
      locationScore: l.spread ? l.score : null,
      metrics: r.m,
    };
  });

  const sorted = [...scored].sort((a, b) => b.score - a.score);
  return sorted.map((s) => ({ ...s, rank: 1 + sorted.filter((o) => o.score > s.score + 1e-9).length }));
}
