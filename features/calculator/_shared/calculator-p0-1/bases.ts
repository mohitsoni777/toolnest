/**
 * Exact number-base helpers (2 to 36) shared by the Number Base Converter and the Binary Calculator.
 * Integers use BigInt, so there is no 2^53 limit; fractions are converted with exact rational arithmetic.
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);

export const DIGIT_CHARS = "0123456789abcdefghijklmnopqrstuvwxyz";
export const MAX_INPUT_CHARS = 3000;

const BASE_NAMES: Record<number, string> = { 2: "binary", 8: "octal", 10: "decimal", 16: "hexadecimal" };

export function baseLabel(base: number): string {
  return BASE_NAMES[base] ?? `base ${base}`;
}

function digitRule(base: number): string {
  if (base === 2) return "binary uses only 0 and 1";
  if (base === 8) return "octal uses 0 to 7";
  if (base === 10) return "decimal uses 0 to 9";
  if (base === 16) return "hexadecimal uses 0 to 9 and A to F";
  const last = DIGIT_CHARS[base - 1];
  return `base ${base} uses 0 to ${base <= 10 ? last : `9 and A to ${last.toUpperCase()}`}`;
}

export interface ParsedNumber {
  negative: boolean;
  int: bigint;
  /** Digit values after the point, in the base they were typed in, without trailing zeros. */
  frac: number[];
}

export type ParseResult = { ok: true; value: ParsedNumber } | { ok: false; error: string };

const fail = (error: string): ParseResult => ({ ok: false, error });

function parseDigits(digits: string, base: number): bigint {
  if (digits === "") return ZERO;
  if (base === 10) return BigInt(digits);
  if (base === 2) return BigInt(`0b${digits}`);
  if (base === 8) return BigInt(`0o${digits}`);
  if (base === 16) return BigInt(`0x${digits}`);
  const b = BigInt(base);
  let n = ZERO;
  for (const c of digits) n = n * b + BigInt(DIGIT_CHARS.indexOf(c.toLowerCase()));
  return n;
}

/**
 * Reads a number typed in `base`. Accepts a leading + or -, a 0b / 0o / 0x prefix that matches the base,
 * spaces and underscores between digits, thousands commas in decimal, and one decimal point.
 */
export function parseNumber(input: string, base: number): ParseResult {
  if (!Number.isInteger(base) || base < 2 || base > 36) return fail("Choose a base from 2 to 36.");
  let s = input.trim().replace(/−/g, "-");
  if (s.length > MAX_INPUT_CHARS) return fail(`That number is too long (the limit is ${MAX_INPUT_CHARS.toLocaleString("en-US")} characters).`);
  let negative = false;
  if (s.startsWith("-") || s.startsWith("+")) {
    negative = s[0] === "-";
    s = s.slice(1).trimStart();
  }
  const prefix = base === 2 ? "0b" : base === 8 ? "0o" : base === 16 ? "0x" : "";
  if (prefix && s.slice(0, 2).toLowerCase() === prefix) s = s.slice(2);
  if (base === 10 && s.includes(",")) {
    if (!/^\d{1,3}(?:,\d{3})+(?:\.\d*)?$/.test(s.replace(/\s+/g, ""))) {
      return fail("Commas are only accepted as thousands separators, like 1,234,567. Use a dot for the decimal point.");
    }
    s = s.replace(/,/g, "");
  }
  s = s.replace(/[\s_]/g, "");
  if (s === "") return fail("Enter a number.");
  const dot = s.indexOf(".");
  if (dot !== s.lastIndexOf(".")) return fail("A number can have only one decimal point.");
  const intPart = dot >= 0 ? s.slice(0, dot) : s;
  const fracPart = dot >= 0 ? s.slice(dot + 1) : "";
  if (intPart === "" && fracPart === "") return fail("Enter some digits.");
  for (const c of intPart + fracPart) {
    const v = DIGIT_CHARS.indexOf(c.toLowerCase());
    if (v < 0 || v >= base) return fail(`"${c}" is not a valid ${baseLabel(base)} digit (${digitRule(base)}).`);
  }
  const frac = [...fracPart].map((c) => DIGIT_CHARS.indexOf(c.toLowerCase()));
  while (frac.length && frac[frac.length - 1] === 0) frac.pop();
  const int = parseDigits(intPart, base);
  return { ok: true, value: { negative: negative && (int !== ZERO || frac.length > 0), int, frac } };
}

export function intToString(int: bigint, base: number, upper = false): string {
  const s = int.toString(base);
  return upper ? s.toUpperCase() : s;
}

/** Converts the digits after the point from one base to another. `exact` is false when the digits had to be cut off. */
export function convertFraction(frac: number[], from: number, to: number, maxDigits: number): { digits: number[]; exact: boolean } {
  if (frac.length === 0) return { digits: [], exact: true };
  const fb = BigInt(from);
  const tb = BigInt(to);
  let num = ZERO;
  let den = ONE;
  for (const d of frac) {
    num = num * fb + BigInt(d);
    den *= fb;
  }
  const digits: number[] = [];
  while (num !== ZERO && digits.length < maxDigits) {
    num *= tb;
    const digit = num / den;
    digits.push(Number(digit));
    num -= digit * den;
  }
  return { digits, exact: num === ZERO };
}

export interface ConvertOptions {
  upper?: boolean;
  /** Most digits to produce after the point. Default 32. */
  maxFractionDigits?: number;
}

/** The number written in `to`, with an ASCII minus sign and no grouping. */
export function toBaseString(p: ParsedNumber, from: number, to: number, { upper = false, maxFractionDigits = 32 }: ConvertOptions = {}): { text: string; exact: boolean } {
  const intText = intToString(p.int, to, upper);
  const { digits, exact } = convertFraction(p.frac, from, to, maxFractionDigits);
  const chars = digits.map((d) => (upper ? DIGIT_CHARS[d].toUpperCase() : DIGIT_CHARS[d])).join("");
  return { text: `${p.negative ? "-" : ""}${intText}${chars ? `.${chars}` : ""}`, exact };
}

/** The integer part with the sign applied. */
export function signedInt(p: ParsedNumber): bigint {
  return p.negative ? -p.int : p.int;
}

const GROUPS: Record<number, { size: number; sep: string }> = { 2: { size: 4, sep: " " }, 8: { size: 3, sep: " " }, 10: { size: 3, sep: "," }, 16: { size: 4, sep: " " } };

/** Adds digit separators for easier reading: 1111 0000, 0xDEAD BEEF, 1,234,567. Other bases are left alone. */
export function groupDigits(text: string, base: number): string {
  const g = GROUPS[base];
  if (!g) return text;
  const m = /^(-?)([0-9a-z]*)(?:\.([0-9a-z]*))?$/i.exec(text);
  if (!m) return text;
  const [, sign, intPart, fracPart] = m;
  const re = new RegExp(`\\B(?=(.{${g.size}})+$)`, "g");
  const groupedInt = intPart.replace(re, g.sep);
  const groupedFrac = fracPart ? (fracPart.match(new RegExp(`.{1,${g.size}}`, "g")) ?? []).join(g.sep === "," ? "" : g.sep) : undefined;
  return `${sign}${groupedInt}${groupedFrac !== undefined ? `.${groupedFrac}` : ""}`;
}

/** Number of bits needed to write a non-negative integer in binary (0 needs 1 bit). */
export function bitLength(n: bigint): number {
  return n === ZERO ? 1 : n.toString(2).length;
}

/**
 * The value as an unsigned `bits`-bit pattern (two's complement for negatives), or null when it does not fit
 * in either the signed or the unsigned range of that width.
 */
export function toBitPattern(value: bigint, bits: number): { pattern: bigint; kind: "signed" | "unsigned" | "either" } | null {
  const b = BigInt(bits);
  const signedMin = -(ONE << (b - ONE));
  const signedMax = (ONE << (b - ONE)) - ONE;
  const unsignedMax = (ONE << b) - ONE;
  if (value < signedMin || value > unsignedMax) return null;
  const pattern = BigInt.asUintN(bits, value);
  if (value < ZERO) return { pattern, kind: "signed" };
  if (value > signedMax) return { pattern, kind: "unsigned" };
  return { pattern, kind: "either" };
}
