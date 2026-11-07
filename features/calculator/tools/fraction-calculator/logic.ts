/**
 * Exact fraction arithmetic with BigInt, so numerators and denominators can be as large as you like
 * and results are never rounded. No React, no DOM.
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TEN = BigInt(10);
const HUNDRED = BigInt(100);

/** A fraction n/d. The denominator is always positive; the sign lives in the numerator. */
export interface Frac {
  n: bigint;
  d: bigint;
}

export type Op = "add" | "sub" | "mul" | "div";

export const OP_SYMBOL: Record<Op, string> = { add: "+", sub: "-", mul: "×", div: "÷" };

const abs = (x: bigint): bigint => (x < ZERO ? -x : x);

export function gcd(a: bigint, b: bigint): bigint {
  let x = abs(a);
  let y = abs(b);
  while (y !== ZERO) [x, y] = [y, x % y];
  return x;
}

export function lcm(a: bigint, b: bigint): bigint {
  if (a === ZERO || b === ZERO) return ZERO;
  return abs((a / gcd(a, b)) * b);
}

/** Builds n/d with a positive denominator, without reducing. */
export function frac(n: bigint, d: bigint): Frac {
  if (d === ZERO) throw new Error("A denominator can't be zero.");
  return d < ZERO ? { n: -n, d: -d } : { n, d };
}

/** Lowest terms. 0 becomes 0/1. */
export function reduce(f: Frac): Frac {
  const g = gcd(f.n, f.d);
  return g <= ONE ? f : { n: f.n / g, d: f.d / g };
}

export const isWhole = (f: Frac): boolean => f.d === ONE;

/** Compares two fractions: -1, 0 or 1. */
export function compare(a: Frac, b: Frac): -1 | 0 | 1 {
  const diff = a.n * b.d - b.n * a.d;
  return diff < ZERO ? -1 : diff > ZERO ? 1 : 0;
}

/** Text such as "7/4", or just "5" for whole numbers. ASCII minus. */
export function formatFrac(f: Frac): string {
  return f.d === ONE ? f.n.toString() : `${f.n}/${f.d}`;
}

export interface Mixed {
  negative: boolean;
  whole: bigint;
  n: bigint;
  d: bigint;
}

/** Splits an improper fraction into whole part and proper fraction: 11/4 is 2 and 3/4. */
export function toMixed(f: Frac): Mixed {
  const n = abs(f.n);
  return { negative: f.n < ZERO, whole: n / f.d, n: n % f.d, d: f.d };
}

/** "2 3/4", "3/4", "-2 3/4" or "5". */
export function formatMixed(f: Frac): string {
  const m = toMixed(f);
  const sign = m.negative ? "-" : "";
  if (m.n === ZERO) return `${sign}${m.whole}`;
  if (m.whole === ZERO) return `${sign}${m.n}/${m.d}`;
  return `${sign}${m.whole} ${m.n}/${m.d}`;
}

// ───────────────────────── arithmetic (unreduced results) ─────────────────────────

/** Combines two fractions. The result is not reduced; call `reduce` for lowest terms. Throws on division by zero. */
export function combine(op: Op, a: Frac, b: Frac): Frac {
  switch (op) {
    case "add":
    case "sub": {
      const l = lcm(a.d, b.d);
      const x = a.n * (l / a.d);
      const y = b.n * (l / b.d);
      return { n: op === "add" ? x + y : x - y, d: l };
    }
    case "mul":
      return frac(a.n * b.n, a.d * b.d);
    case "div":
      if (b.n === ZERO) throw new Error("You can't divide by zero.");
      return frac(a.n * b.d, a.d * b.n);
  }
}

// ───────────────────────── decimals and percentages ─────────────────────────

export interface DecimalExpansion {
  negative: boolean;
  int: string;
  /** Digits before the repeating part (or all digits when the decimal ends). */
  fixed: string;
  /** The repeating block, empty when the decimal terminates. */
  repeat: string;
  /** True when the expansion was cut off before it ended or repeated. */
  truncated: boolean;
}

/** Long division with remainder tracking, so 1/6 is 0.1(6) and 1/7 is 0.(142857). */
export function decimalExpansion(f: Frac, maxDigits = 200): DecimalExpansion {
  const n = abs(f.n);
  const int = n / f.d;
  let r = n % f.d;
  const digits: string[] = [];
  const seen = new Map<string, number>();
  let repeatStart = -1;
  while (r !== ZERO && digits.length < maxDigits) {
    const key = r.toString();
    const earlier = seen.get(key);
    if (earlier !== undefined) {
      repeatStart = earlier;
      break;
    }
    seen.set(key, digits.length);
    r *= TEN;
    digits.push((r / f.d).toString());
    r %= f.d;
  }
  const negative = f.n < ZERO;
  if (repeatStart >= 0) {
    return { negative, int: int.toString(), fixed: digits.slice(0, repeatStart).join(""), repeat: digits.slice(repeatStart).join(""), truncated: false };
  }
  return { negative, int: int.toString(), fixed: digits.join(""), repeat: "", truncated: r !== ZERO };
}

/** "0.375", "0.1(6)" or "0.(3)". Digits that repeat forever are written in brackets. */
export function formatExpansion(e: DecimalExpansion): string {
  const sign = e.negative ? "-" : "";
  const tail = e.fixed || e.repeat ? `.${e.fixed}${e.repeat ? `(${e.repeat})` : ""}${e.truncated ? "…" : ""}` : "";
  return `${sign}${e.int}${tail}`;
}

/** Rounded half away from zero to `places` decimal places, without trailing zeros: 1/3 to 4 places is 0.3333. */
export function roundedDecimal(f: Frac, places: number): string {
  const scale = TEN ** BigInt(places);
  const scaled = (BigInt(2) * abs(f.n) * scale + f.d) / (BigInt(2) * f.d);
  let s = scaled.toString().padStart(places + 1, "0");
  const int = s.slice(0, s.length - places);
  s = places > 0 ? `${int}.${s.slice(s.length - places)}`.replace(/\.?0+$/, "") : int;
  return scaled === ZERO || f.n >= ZERO ? s : `-${s}`;
}

export interface Conversions {
  mixed: string;
  /** Exact decimal, with repeating digits in brackets. */
  decimal: string;
  /** True when `decimal` does not end (it repeats or was cut off). */
  decimalIsInexact: boolean;
  /** A rounded version of the decimal, for quick reading. */
  decimalRounded: string;
  percent: string;
  percentIsInexact: boolean;
}

export function conversions(f: Frac): Conversions {
  const dec = decimalExpansion(f);
  const pct = decimalExpansion({ n: f.n * HUNDRED, d: f.d });
  const inexact = (e: DecimalExpansion) => e.repeat !== "" || e.truncated;
  return {
    mixed: formatMixed(f),
    decimal: formatExpansion(dec),
    decimalIsInexact: inexact(dec),
    decimalRounded: roundedDecimal(f, 6),
    percent: `${inexact(pct) ? `≈ ${roundedDecimal({ n: f.n * HUNDRED, d: f.d }, 4)}` : formatExpansion(pct)}%`,
    percentIsInexact: inexact(pct),
  };
}

// ───────────────────────── reading input ─────────────────────────

const INTEGER_RE = /^[+-]?\d+$/;
const DECIMAL_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
const MAX_INPUT = 600;

/** An integer or decimal such as "7", "-0.375" or ".5", as an exact fraction. */
function parseTerm(t: string): Frac {
  if (!DECIMAL_RE.test(t)) throw new Error(`"${t.length > 20 ? `${t.slice(0, 20)}…` : t}" is not a number.`);
  const negative = t.startsWith("-");
  const body = t.replace(/^[+-]/, "");
  const [intDigits = "", fracDigits = ""] = body.split(".");
  const n = BigInt(`${intDigits || "0"}${fracDigits}`);
  const d = TEN ** BigInt(fracDigits.length);
  return { n: negative ? -n : n, d };
}

/**
 * Reads "3/4", "-7/3", "2 3/4", "-2 3/4", "5", "0.375" or "1.5/2" as an exact, reduced fraction.
 * Throws an Error with a plain-language message when the text isn't understood.
 */
export function parseFractionText(text: string): Frac {
  const s = text.trim().replace(/−/g, "-").replace(/[⁄∕]/g, "/").replace(/\s*\/\s*/g, "/").replace(/\s+/g, " ");
  if (!s) throw new Error("Enter a fraction, a mixed number or a decimal, for example 3/4, 2 3/4 or 0.75.");
  if (s.length > MAX_INPUT) throw new Error("That number is too long.");
  const mixed = /^([+-]?\d+) (\d+)\/(\d+)$/.exec(s);
  if (mixed) {
    const d = BigInt(mixed[3]);
    if (d === ZERO) throw new Error("A denominator can't be zero.");
    const whole = BigInt(mixed[1]);
    const total = abs(whole) * d + BigInt(mixed[2]);
    return reduce({ n: mixed[1].startsWith("-") ? -total : total, d });
  }
  const slash = s.split("/");
  if (slash.length === 2) {
    const top = parseTerm(slash[0]);
    const bottom = parseTerm(slash[1]);
    if (bottom.n === ZERO) throw new Error("A denominator can't be zero.");
    return reduce(frac(top.n * bottom.d, top.d * bottom.n));
  }
  if (slash.length === 1 && DECIMAL_RE.test(s)) return reduce(parseTerm(s));
  throw new Error(`Couldn't read "${s.length > 24 ? `${s.slice(0, 24)}…` : s}". Try 3/4, 2 3/4 or 0.75.`);
}

export interface FractionParts {
  whole: string;
  num: string;
  den: string;
}

export interface ReadParts {
  /** The value as an improper fraction, not reduced (so the steps can show the original denominators). */
  raw: Frac;
  /** Explains the mixed-number conversion when a whole part was entered. */
  note?: string;
}

const intOrNull = (s: string): bigint | null => {
  const t = s.trim().replace(/−/g, "-");
  if (t === "" || t === "-" || t === "+") return null;
  if (!INTEGER_RE.test(t)) throw new Error(`"${s.trim()}" is not a whole number. Fractions use whole numbers on the top and bottom.`);
  return BigInt(t);
};

/**
 * Reads the three boxes of a fraction input (whole part, numerator, denominator).
 * Leave the whole part empty for a plain fraction, or the fraction empty for a whole number.
 */
export function readParts(p: FractionParts, label: string): ReadParts {
  const whole = intOrNull(p.whole);
  const num = intOrNull(p.num);
  const den = intOrNull(p.den);
  if (num === null && den === null) {
    if (whole === null) throw new Error(`Enter ${label}.`);
    return { raw: { n: whole, d: ONE } };
  }
  if (num === null) throw new Error(`Enter the numerator (top number) of ${label}.`);
  if (den === null) throw new Error(`Enter the denominator (bottom number) of ${label}.`);
  if (den === ZERO) throw new Error(`The denominator of ${label} can't be zero.`);
  if (whole === null || whole === ZERO) {
    // A plain fraction. A minus sign on a whole part of "-0" is ignored; use the numerator for the sign.
    return { raw: frac(num, den) };
  }
  if (num < ZERO || den < ZERO) throw new Error(`In a mixed number, put the minus sign on the whole number only, for example -2 3/4 (${label}).`);
  const negative = p.whole.trim().replace(/−/g, "-").startsWith("-");
  const magnitude = abs(whole) * den + num;
  return {
    raw: { n: negative ? -magnitude : magnitude, d: den },
    note: `${negative ? "-" : ""}${abs(whole)} ${num}/${den} = (${abs(whole)} × ${den} + ${num}) ÷ ${den} = ${negative ? "-" : ""}${magnitude}/${den}`,
  };
}

// ───────────────────────── worked solution ─────────────────────────

export interface Solution {
  /** Lowest terms. */
  result: Frac;
  /** The result before reducing. */
  raw: Frac;
  steps: string[];
}

/** Calculates a op b exactly and explains each step. `a` and `b` may be unreduced. */
export function solve(op: Op, a: Frac, b: Frac, notes: string[] = []): Solution {
  const raw = combine(op, a, b);
  const result = reduce(raw);
  const steps = [...notes];
  const sym = OP_SYMBOL[op];
  if (op === "add" || op === "sub") {
    const l = lcm(a.d, b.d);
    if (a.d === b.d) {
      steps.push(`The denominators are already the same (${a.d}).`);
    } else {
      steps.push(`The least common denominator of ${a.d} and ${b.d} is ${l}.`);
      const rewrites: string[] = [];
      if (a.d !== l) rewrites.push(`${formatFrac(a)} = ${a.n * (l / a.d)}/${l}`);
      if (b.d !== l) rewrites.push(`${formatFrac(b)} = ${b.n * (l / b.d)}/${l}`);
      steps.push(`${rewrites.join(" and ")}.`);
    }
    const x = a.n * (l / a.d);
    const y = b.n * (l / b.d);
    steps.push(`${x}/${l} ${sym} ${y < ZERO ? `(${y}/${l})` : `${y}/${l}`} = ${raw.n}/${l}.`);
  } else if (op === "mul") {
    steps.push(`Multiply the numerators and the denominators: (${a.n} × ${b.n}) ÷ (${a.d} × ${b.d}) = ${raw.n}/${raw.d}.`);
  } else {
    const recip = frac(b.d, b.n);
    steps.push(`Dividing by a fraction means multiplying by its reciprocal: ${formatFrac(a)} × ${formatFrac(recip)}.`);
    steps.push(`(${a.n} × ${recip.n}) ÷ (${a.d} × ${recip.d}) = ${raw.n}/${raw.d}.`);
  }
  const g = gcd(raw.n, raw.d);
  if (raw.n === ZERO) steps.push("The numerator is 0, so the answer is 0.");
  else if (g > ONE) steps.push(`Simplify: divide the top and bottom by their greatest common divisor, ${g}: ${raw.n}/${raw.d} = ${formatFrac(result)}.`);
  else steps.push(`${formatFrac(raw)} is already in lowest terms.`);
  if (!isWhole(result) && abs(result.n) > result.d) steps.push(`As a mixed number: ${formatMixed(result)}.`);
  return { result, raw, steps };
}

/** Explains how a fraction is simplified. */
export function simplifySteps(original: Frac, rawText: string): string[] {
  const result = reduce(original);
  const g = gcd(original.n, original.d);
  const steps: string[] = [];
  if (g > ONE) {
    steps.push(`The greatest common divisor of ${abs(original.n)} and ${original.d} is ${g}.`);
    steps.push(`Divide the top and bottom by ${g}: ${original.n}/${original.d} = ${formatFrac(result)}.`);
  } else {
    steps.push(`${rawText.trim()} is already in lowest terms: ${formatFrac(result)}.`);
  }
  return steps;
}

/** The next few equivalent fractions: 3/4 gives 6/8, 9/12, 12/16. */
export function equivalentFractions(f: Frac, count = 3): string[] {
  const out: string[] = [];
  for (let k = 2; k < count + 2; k++) {
    const m = BigInt(k);
    out.push(`${f.n * m}/${f.d * m}`);
  }
  return out;
}
