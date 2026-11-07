"use client";

import { CalculatorTool, num, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { CodeBlock } from "@/components/ui";
import { OP_LABELS, calculateBinary, isShift, needsB, otherBases, type BinOp } from "./logic";

const opOf = (v: Values): BinOp => str(v, "op", "and") as BinOp;

const OP_ORDER: BinOp[] = ["and", "or", "xor", "not", "add", "sub", "nand", "nor", "xnor", "mul", "div", "shl", "shr"];

const fields: FieldDef[] = [
  {
    type: "select",
    key: "op",
    label: "Operation",
    default: "and",
    width: "full",
    options: OP_ORDER.map((op) => ({ value: op, label: OP_LABELS[op] })),
  },
  {
    type: "text",
    key: "a",
    label: "First binary number (A)",
    default: "1011",
    placeholder: "1011",
    width: "full",
    hint: "Digits 0 and 1 only. Spaces, underscores and a 0b prefix are ignored.",
  },
  {
    type: "text",
    key: "b",
    label: "Second binary number (B)",
    default: "0110",
    placeholder: "0110",
    width: "full",
    showIf: (v) => needsB(opOf(v)),
  },
  {
    type: "number",
    key: "shift",
    label: "Shift by",
    default: 2,
    min: 0,
    max: 4096,
    step: 1,
    suffix: "bits",
    showIf: (v) => isShift(opOf(v)),
  },
  {
    type: "select",
    key: "width",
    label: "Bit width",
    default: "auto",
    width: "full",
    hint: "Auto uses as many bits as the numbers need. A fixed width pads the result, limits NOT and shifts to that register, and shows overflow for + − ×.",
    options: [
      { value: "auto", label: "Auto (as wide as the numbers)" },
      { value: "4", label: "4-bit" },
      { value: "8", label: "8-bit (byte)" },
      { value: "16", label: "16-bit" },
      { value: "32", label: "32-bit" },
      { value: "64", label: "64-bit" },
    ],
  },
];

function compute(v: Values): CalcResult {
  const op = opOf(v);
  const width = str(v, "width", "auto") === "auto" ? 0 : Number(str(v, "width"));
  let r;
  try {
    r = calculateBinary({ a: str(v, "a"), b: str(v, "b"), op, shift: num(v, "shift", 0), width });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "These numbers can't be used together." };
  }
  const other = otherBases(r.value);
  const bitwise = op !== "add" && op !== "sub" && op !== "mul" && op !== "div";
  const outputs: CalcOutput[] = [
    {
      label: op === "div" ? "Quotient (binary)" : "Result (binary)",
      value: r.binary,
      format: "text",
      highlight: true,
      hint: bitwise ? `${r.bits}-bit result` : `needs ${r.bits} bit${r.bits === 1 ? "" : "s"}`,
    },
    { label: op === "div" ? "Quotient (decimal)" : "Decimal", value: other.decimal, format: "text" },
    { label: "Hexadecimal", value: other.hex, format: "text" },
    { label: "Octal", value: other.octal, format: "text" },
  ];
  if (r.remainder !== null) {
    outputs.push({
      label: "Remainder (binary)",
      value: r.remainder < BigInt(0) ? `-${(-r.remainder).toString(2)}` : r.remainder.toString(2),
      format: "text",
      hint: `${r.remainder.toString()} in decimal`,
    });
  }
  if (r.wrapped) {
    outputs.push({
      label: `Stored in ${r.wrapped.bits} bits`,
      value: r.wrapped.binary,
      format: "text",
      hint: r.wrapped.overflow ? "overflow: the exact result does not fit" : "fits without overflow",
    });
  }
  return {
    outputs,
    warning: r.warnings.length ? r.warnings.join(" ") : undefined,
    notes: r.notes,
    extra: <CodeBlock code={r.working} label="Working" maxHeight={320} />,
  };
}

export default function BinaryCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="calculator-binary-calculator"
      formula={
        <>
          <p>
            <strong>AND</strong> gives 1 only where both bits are 1, <strong>OR</strong> gives 1 where either bit is 1, and <strong>XOR</strong> gives 1 where exactly one bit is 1.{" "}
            <strong>NOT</strong> flips every bit within the register width; NAND, NOR and XNOR are AND, OR and XOR followed by NOT.
          </p>
          <p>
            <strong>Addition, subtraction and multiplication</strong> are exact, so the result can be longer than the inputs or negative (shown with a minus sign). With a fixed bit width the
            calculator also shows what a register of that size would store: the low bits for an overflow, or the two&apos;s complement pattern for a negative result.
          </p>
          <p>
            <strong>Division</strong> is whole-number division: the quotient is rounded toward zero and the remainder satisfies A = quotient × B + remainder. <strong>Shift left</strong> by n multiplies
            by 2ⁿ and <strong>shift right</strong> divides by 2ⁿ, dropping the bits that fall off the end. Bitwise operations need non-negative inputs.
          </p>
        </>
      }
    />
  );
}
