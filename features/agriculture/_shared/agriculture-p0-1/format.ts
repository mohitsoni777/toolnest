/** Number formatting helpers that behave the same on the server and in the browser. */

const cache = new Map<string, Intl.NumberFormat>();

function formatter(max: number, min: number): Intl.NumberFormat {
  const key = `${max}:${min}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat("en-US", { maximumFractionDigits: max, minimumFractionDigits: Math.min(min, max) });
    cache.set(key, f);
  }
  return f;
}

/** 1234.5 -> "1,234.5". Returns an em dash for NaN or Infinity and never prints "-0". */
export function fmt(n: number, maxDecimals = 2, minDecimals = 0): string {
  if (!Number.isFinite(n)) return "—";
  const scale = 10 ** maxDecimals;
  const clean = Math.abs(Math.round(n * scale) / scale) < 1 / scale ? 0 : n;
  return formatter(maxDecimals, minDecimals).format(clean);
}

/** Picks decimals from the size of the number so small values keep their meaning. */
export function fmtSmart(n: number): string {
  if (!Number.isFinite(n)) return "—";
  const a = Math.abs(n);
  let decimals: number;
  if (a === 0) decimals = 0;
  else if (a >= 100_000) decimals = 0;
  else if (a >= 100) decimals = 1;
  else if (a >= 1) decimals = 2;
  else decimals = Math.min(6, Math.ceil(-Math.log10(a)) + 2);
  return fmt(n, decimals);
}

/** Significant-digit formatting for conversions: 0.4046856 -> "0.404686", 4046.8564 -> "4,046.86". */
export function fmtSig(n: number, sig = 6): string {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "0";
  const p = Number(n.toPrecision(sig));
  const decimals = Math.max(0, sig - 1 - Math.floor(Math.log10(Math.abs(p))));
  return fmt(p, Math.min(decimals, 12));
}

/** Whole number with grouping, e.g. plants or bags. */
export function fmtInt(n: number): string {
  return fmt(Math.round(n), 0);
}

/** Rounds up to a whole number and formats it (bags, packets, plants). */
export function fmtCeil(n: number): string {
  return fmt(Math.ceil(n - 1e-9), 0);
}

/** 0.4 -> "40%". */
export function fmtPct(fraction: number, decimals = 0): string {
  return `${fmt(fraction * 100, decimals)}%`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function round(n: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round((n + Number.EPSILON) * f) / f;
}

export function sum(values: number[]): number {
  let s = 0;
  for (const v of values) s += v;
  return s;
}
