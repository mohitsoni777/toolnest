/**
 * Binary Calculator logic: bitwise operations and arithmetic on binary numbers of any size (BigInt),
 * with optional fixed bit widths and a worked, column-aligned solution.
 */
import { bitLength, parseNumber } from "@/features/calculator/_shared/calculator-p0-1/bases";

export type BinOp = "and" | "or" | "xor" | "nand" | "nor" | "xnor" | "not" | "shl" | "shr" | "add" | "sub" | "mul" | "div";

export const OP_LABELS: Record<BinOp, string> = {
  and: "AND (A & B)",
  or: "OR (A | B)",
  xor: "XOR (A ^ B)",
  nand: "NAND (NOT (A AND B))",
  nor: "NOR (NOT (A OR B))",
  xnor: "XNOR (NOT (A XOR B))",
  not: "NOT (invert every bit of A)",
  add: "Addition (A + B)",
  sub: "Subtraction (A − B)",
  mul: "Multiplication (A × B)",
  div: "Division (A ÷ B, whole numbers)",
  shl: "Shift left (A << n)",
  shr: "Shift right (A >> n)",
};

const ZERO = BigInt(0);
const ONE = BigInt(1);

export const BITWISE_TWO: BinOp[] = ["and", "or", "xor", "nand", "nor", "xnor"];
export const needsB = (op: BinOp): boolean => BITWISE_TWO.includes(op) || op === "add" || op === "sub" || op === "mul" || op === "div";
export const isShift = (op: BinOp): boolean => op === "shl" || op === "shr";
const isBitwise = (op: BinOp): boolean => BITWISE_TWO.includes(op) || op === "not" || isShift(op);

export interface BinaryInput {
  a: string;
  b: string;
  op: BinOp;
  /** Shift distance for the shift operations. */
  shift: number;
  /** Register width in bits, or 0 for "auto" (as wide as the numbers need). */
  width: number;
}

export interface BinaryResult {
  op: BinOp;
  a: bigint;
  b: bigint | null;
  /** The exact result (for division, the quotient). */
  value: bigint;
  /** The result as binary digits. Bitwise results are padded to `bits`; a negative result starts with "-". */
  binary: string;
  /** Width of the bitwise result, or the bits needed for an arithmetic result. */
  bits: number;
  remainder: bigint | null;
  /** The result as it would sit in a fixed-width register, when a width was chosen for arithmetic. */
  wrapped: { bits: number; value: bigint; binary: string; overflow: boolean } | null;
  /** Bits that were shifted out of a fixed-width register (shift left only), or null. */
  lostBits: bigint | null;
  /** Things to watch out for: overflow, bits lost in a shift, a negative result in a fixed register. */
  warnings: string[];
  /** Plain explanations of the convention used. */
  notes: string[];
  /** Column-aligned working, ready to show in a monospace block. */
  working: string;
}

const group4 = (s: string): string => s.replace(/\B(?=(.{4})+$)/g, " ");
/** "an 8-bit register", "a 16-bit register". */
const reg = (w: number): string => `${w === 8 ? "an" : "a"} ${w}-bit register`;
const binStr = (x: bigint): string => (x < ZERO ? `-${(-x).toString(2)}` : x.toString(2));
const maskOf = (bits: number): bigint => (ONE << BigInt(bits)) - ONE;

function readOperand(text: string, label: string): bigint {
  const r = parseNumber(text, 2);
  if (!r.ok) throw new Error(`${label}: ${r.error}`);
  if (r.value.frac.length > 0) throw new Error(`${label}: this calculator works with whole numbers, so remove the point.`);
  return r.value.negative ? -r.value.int : r.value.int;
}

function checkFits(x: bigint, label: string, width: number): void {
  const need = bitLength(x < ZERO ? -x : x);
  if (width > 0 && need > width) throw new Error(`${label} needs ${need} bits but the width is set to ${width}-bit. Choose a wider register or Auto.`);
}

/** Calculates `input` and explains it. Throws an Error with a plain-language message for bad input. */
export function calculateBinary(input: BinaryInput): BinaryResult {
  const { op, width } = input;
  const a = readOperand(input.a, "First number");
  const b = needsB(op) ? readOperand(input.b, "Second number") : null;
  const notes: string[] = [];
  const warnings: string[] = [];

  if (isBitwise(op) && (a < ZERO || (b !== null && b < ZERO))) {
    throw new Error("Bitwise operations and shifts need non-negative numbers. To work with a negative value, enter its two's complement bit pattern, for example 11111111 for −1 in 8 bits.");
  }
  checkFits(a, "The first number", width);
  if (b !== null) checkFits(b, "The second number", width);

  let value: bigint;
  let remainder: bigint | null = null;
  let lostBits: bigint | null = null;
  let bits: number;

  if (BITWISE_TWO.includes(op) || op === "not") {
    bits = width > 0 ? width : Math.max(bitLength(a), b !== null ? bitLength(b) : 1);
    const mask = maskOf(bits);
    const bb = b ?? ZERO;
    switch (op) {
      case "and":
        value = a & bb;
        break;
      case "or":
        value = a | bb;
        break;
      case "xor":
        value = a ^ bb;
        break;
      case "nand":
        value = mask ^ (a & bb);
        break;
      case "nor":
        value = mask ^ (a | bb);
        break;
      case "xnor":
        value = mask ^ (a ^ bb);
        break;
      default:
        value = mask ^ a; // not
    }
    if (op === "not" || op === "nand" || op === "nor" || op === "xnor") {
      notes.push(width > 0 ? `Inverted within ${reg(bits)}.` : `Inverted within ${bits} bit${bits === 1 ? "" : "s"}, the width of the longer input. Pick a bit width to invert more bits.`);
    }
  } else if (isShift(op)) {
    const n = Math.trunc(input.shift);
    if (!Number.isFinite(input.shift) || n < 0) throw new Error("The shift distance must be 0 or more.");
    if (n > 4096) throw new Error("The shift distance can be at most 4096 bits.");
    const bn = BigInt(n);
    if (op === "shl") {
      const full = a << bn;
      if (width > 0) {
        value = full & maskOf(width);
        lostBits = full >> BigInt(width);
        bits = width;
        if (lostBits !== ZERO) warnings.push(`${lostBits.toString(2)} was shifted out of ${reg(width)} and lost.`);
      } else {
        value = full;
        bits = bitLength(full);
        notes.push("With Auto width the number simply grows. Pick a bit width to see bits fall off the end, as in a real register.");
      }
    } else {
      value = a >> bn;
      bits = width > 0 ? width : bitLength(a);
      notes.push("This is a logical shift: zeros enter on the left, so it equals division by 2 per bit, rounded down.");
    }
    if (width === 0 && op === "shl") bits = bitLength(value);
  } else {
    const bb = b as bigint;
    switch (op) {
      case "add":
        value = a + bb;
        break;
      case "sub":
        value = a - bb;
        break;
      case "mul":
        value = a * bb;
        break;
      default:
        if (bb === ZERO) throw new Error("You can't divide by zero.");
        value = a / bb; // truncates toward zero, like most programming languages
        remainder = a % bb;
    }
    bits = bitLength(value < ZERO ? -value : value);
  }

  const bitwise = isBitwise(op);
  const binary = bitwise ? value.toString(2).padStart(bits, "0") : binStr(value);

  let wrapped: BinaryResult["wrapped"] = null;
  if (!bitwise && op !== "div" && width > 0) {
    const w = BigInt.asUintN(width, value);
    const overflow = value < ZERO || value > maskOf(width);
    wrapped = { bits: width, value: w, binary: w.toString(2).padStart(width, "0"), overflow };
    if (overflow) {
      warnings.push(
        value < ZERO
          ? `The exact result is negative. In ${reg(width)} it is stored in two's complement as ${wrapped.binary}.`
          : `The exact result needs ${bits} bits, so ${reg(width)} overflows and keeps only the low ${width} bits: ${wrapped.binary}.`,
      );
    }
  } else if (!bitwise && value < ZERO) {
    notes.push("The result is negative. Choose a bit width to see it in two's complement.");
  }
  if (op === "div") notes.push("Division is whole-number division: the quotient is rounded toward zero and the leftover is the remainder.");

  return { op, a, b, value, binary, bits, remainder, wrapped, lostBits, warnings, notes, working: buildWorking(op, a, b, value, remainder, bits, input.shift, binary) };
}

// ───────────────────────── worked solution ─────────────────────────

const SYMBOL: Partial<Record<BinOp, string>> = { and: "&", or: "|", xor: "^", add: "+", sub: "-", mul: "×", div: "÷" };

function buildWorking(op: BinOp, a: bigint, b: bigint | null, value: bigint, remainder: bigint | null, bits: number, shift: number, binary: string): string {
  const tooLong = Math.max(binary.length, a.toString(2).length, b !== null ? b.toString(2).length : 0) > 128;
  if (tooLong) return "The numbers are too long to lay out column by column (more than 128 bits).";
  const lines: string[] = [];
  const dec = (x: bigint) => x.toString();

  if (BITWISE_TWO.includes(op) || op === "not") {
    const pa = group4(a.toString(2).padStart(bits, "0"));
    const rule = "-".repeat(pa.length + 2);
    const base: BinOp = op === "nand" ? "and" : op === "nor" ? "or" : op === "xnor" ? "xor" : op;
    lines.push(`  ${pa}   A = ${dec(a)}`);
    if (b !== null) lines.push(`${SYMBOL[base]} ${group4(b.toString(2).padStart(bits, "0"))}   B = ${dec(b)}`);
    lines.push(rule);
    if (op === "not") {
      lines.push(`~ ${group4(binary)}   NOT A = ${dec(value)}`);
    } else if (base !== op) {
      const inner = base === "and" ? a & (b as bigint) : base === "or" ? a | (b as bigint) : a ^ (b as bigint);
      lines.push(`  ${group4(inner.toString(2).padStart(bits, "0"))}   A ${base.toUpperCase()} B = ${dec(inner)}`);
      lines.push(`~ ${group4(binary)}   ${op.toUpperCase()} = ${dec(value)}   (every bit inverted)`);
    } else {
      lines.push(`  ${group4(binary)}   ${op.toUpperCase()} = ${dec(value)}`);
    }
  } else if (op === "shl" || op === "shr") {
    const n = Math.trunc(shift);
    lines.push(`  ${group4(a.toString(2).padStart(Math.max(bits, 1), "0"))}   A = ${dec(a)}`);
    lines.push(`  ${op === "shl" ? "<<" : ">>"} ${n}`);
    lines.push("-".repeat(Math.max(8, binary.length + 2)));
    lines.push(`  ${group4(binary)}   = ${dec(value)}`);
  } else if (op === "add") {
    const x = a;
    const y = b as bigint;
    if (x >= ZERO && y >= ZERO) {
      const w = Math.max(x.toString(2).length, y.toString(2).length) + 1;
      const sa = x.toString(2).padStart(w, " ");
      const sb = y.toString(2).padStart(w, " ");
      // Carry into each column: the carry out of the column to its right.
      const carries: string[] = [];
      let carry = 0;
      for (let i = 0; i < w; i++) {
        carries.unshift(carry ? "1" : " ");
        const bitA = sa[w - 1 - i] === "1" ? 1 : 0;
        const bitB = sb[w - 1 - i] === "1" ? 1 : 0;
        carry = (bitA + bitB + carry) >> 1;
      }
      lines.push(`carry  ${carries.join("")}`);
      lines.push(`       ${sa}   A = ${dec(x)}`);
      lines.push(`+      ${sb}   B = ${dec(y)}`);
      lines.push(`       ${"-".repeat(w)}`);
      lines.push(`       ${value.toString(2).padStart(w, " ")}   = ${dec(value)}`);
    } else {
      pushArithmetic(lines, "+", a, y, value);
    }
  } else if (op === "sub") {
    pushArithmetic(lines, "-", a, b as bigint, value);
  } else if (op === "mul") {
    const x = a;
    const y = b as bigint;
    const yBits = (y < ZERO ? -y : y).toString(2);
    if (x >= ZERO && y >= ZERO && yBits.length <= 12 && value.toString(2).length <= 48) {
      const w = value.toString(2).length + 2;
      const pad = (s: string) => s.padStart(w, " ");
      lines.push(`${pad(x.toString(2))}   A = ${dec(x)}`);
      lines.push(`${pad(`× ${y.toString(2)}`)}   B = ${dec(y)}`);
      lines.push("-".repeat(w));
      for (let i = 0; i < yBits.length; i++) {
        const bit = yBits[yBits.length - 1 - i];
        lines.push(`${pad(bit === "1" ? (x << BigInt(i)).toString(2) : "0")}   ${bit === "1" ? (i === 0 ? "A (bit 0 of B is 1)" : `A shifted left ${i} (bit ${i} of B is 1)`) : `0 (bit ${i} of B is 0)`}`);
      }
      lines.push("-".repeat(w));
      lines.push(`${pad(value.toString(2))}   = ${dec(value)}`);
    } else {
      pushArithmetic(lines, "×", x, y, value);
    }
  } else {
    const y = b as bigint;
    lines.push(`${a.toString(2)} ÷ ${y.toString(2)}   (${dec(a)} ÷ ${dec(y)})`);
    lines.push(`quotient  = ${binStr(value)}   (${dec(value)})`);
    lines.push(`remainder = ${binStr(remainder ?? ZERO)}   (${dec(remainder ?? ZERO)})`);
    lines.push(`check: ${binStr(value)} × ${y.toString(2)} + ${binStr(remainder ?? ZERO)} = ${binStr(a)}`);
  }
  return lines.join("\n");
}

function pushArithmetic(lines: string[], sym: string, a: bigint, b: bigint, value: bigint): void {
  const sa = binStr(a);
  const sb = binStr(b);
  const sr = binStr(value);
  const w = Math.max(sa.length, sb.length, sr.length) + 2;
  lines.push(`${sa.padStart(w, " ")}   A = ${a}`);
  lines.push(`${`${sym} ${sb}`.padStart(w, " ")}   B = ${b}`);
  lines.push("-".repeat(w));
  lines.push(`${sr.padStart(w, " ")}   = ${value}`);
}

// ───────────────────────── presentation helpers ─────────────────────────

/** Decimal, hexadecimal and octal text for a result, with a minus sign for negative values. */
export function otherBases(value: bigint): { decimal: string; hex: string; octal: string } {
  const neg = value < ZERO;
  const mag = neg ? -value : value;
  return {
    decimal: value.toLocaleString("en-US"),
    hex: `${neg ? "-" : ""}${mag.toString(16).toUpperCase()}`,
    octal: `${neg ? "-" : ""}${mag.toString(8)}`,
  };
}
