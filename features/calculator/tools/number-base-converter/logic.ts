/**
 * Number Base Converter logic: turns what was typed in one field into every other base.
 * Built on the shared exact base helpers (BigInt integers, rational fractions).
 */
import {
  MAX_INPUT_CHARS,
  baseLabel,
  bitLength,
  groupDigits,
  parseNumber,
  signedInt,
  toBaseString,
  toBitPattern,
  type ParsedNumber,
} from "@/features/calculator/_shared/calculator-p0-1/bases";

export type FieldKey = "bin" | "oct" | "dec" | "hex" | "custom";

export const FIELD_ORDER: FieldKey[] = ["bin", "oct", "dec", "hex", "custom"];

const FIXED: Record<Exclude<FieldKey, "custom">, number> = { bin: 2, oct: 8, dec: 10, hex: 16 };

export const baseOf = (key: FieldKey, customBase: number): number => (key === "custom" ? customBase : FIXED[key]);

const PREFIX: Record<number, string> = { 2: "0b", 8: "0o", 16: "0x" };

export interface Settings {
  upper: boolean;
  group: boolean;
  prefix: boolean;
  maxFractionDigits: number;
}

export interface FieldOutput {
  /** Text to show in the field. */
  display: string;
  /** Text to copy: normalized, without grouping, with the prefix when that setting is on. */
  copy: string;
  /** True when a fraction was cut off because it does not end in this base. */
  truncated: boolean;
}

export interface Conversion {
  parsed: ParsedNumber;
  outputs: Record<FieldKey, FieldOutput>;
  /** Bits needed for the integer part, ignoring the sign. */
  bits: number;
  hasFraction: boolean;
  anyTruncated: boolean;
}

/** Digits with the optional prefix, never with a unicode minus, so the text can be pasted anywhere. */
export function present(raw: string, base: number, { group, prefix }: Pick<Settings, "group" | "prefix">, forCopy = false): string {
  const negative = raw.startsWith("-");
  const body = negative ? raw.slice(1) : raw;
  const text = group && !forCopy ? groupDigits(body, base) : body;
  return `${negative ? "-" : ""}${prefix ? (PREFIX[base] ?? "") : ""}${text}`;
}

export type ConversionResult = { ok: true; value: Conversion } | { ok: false; error: string };

/** Reads `text` in the base of the field it was typed in and writes it in all five fields. */
export function convertAll(text: string, source: FieldKey, customBase: number, settings: Settings): ConversionResult {
  const from = baseOf(source, customBase);
  const parsed = parseNumber(text, from);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const outputs = {} as Record<FieldKey, FieldOutput>;
  let anyTruncated = false;
  for (const key of FIELD_ORDER) {
    const base = baseOf(key, customBase);
    const { text: raw, exact } = toBaseString(parsed.value, from, base, { upper: settings.upper, maxFractionDigits: settings.maxFractionDigits });
    if (!exact) anyTruncated = true;
    outputs[key] = {
      display: key === source ? text : present(raw, base, settings),
      copy: present(raw, base, settings, true),
      truncated: !exact,
    };
  }
  return {
    ok: true,
    value: { parsed: parsed.value, outputs, bits: bitLength(parsed.value.int), hasFraction: parsed.value.frac.length > 0, anyTruncated },
  };
}

export interface SignedRow {
  bits: number;
  binary: string;
  hex: string;
  note: string;
}

/** How a whole number is stored in 8, 16, 32 and 64 bits, including two's complement for negative values. */
export function signedRows(parsed: ParsedNumber, upper: boolean): SignedRow[] {
  if (parsed.frac.length > 0) return [];
  const value = signedInt(parsed);
  return [8, 16, 32, 64].map((bits) => {
    const fit = toBitPattern(value, bits);
    if (!fit) return { bits, binary: "—", hex: "—", note: "Doesn't fit" };
    const binary = groupDigits(fit.pattern.toString(2).padStart(bits, "0"), 2);
    const hexRaw = fit.pattern.toString(16).padStart(bits / 4, "0");
    return {
      bits,
      binary,
      hex: groupDigits(upper ? hexRaw.toUpperCase() : hexRaw, 16),
      note: fit.kind === "signed" ? "signed (two's complement)" : fit.kind === "unsigned" ? "unsigned only" : "signed or unsigned",
    };
  });
}

/** The printable ASCII character for a whole number from 32 to 126, otherwise null. */
export function asciiCharacter(parsed: ParsedNumber): string | null {
  if (parsed.negative || parsed.frac.length > 0) return null;
  if (parsed.int < BigInt(32) || parsed.int > BigInt(126)) return null;
  return String.fromCharCode(Number(parsed.int));
}

export { MAX_INPUT_CHARS, baseLabel };
