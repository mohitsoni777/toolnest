"use client";

import { CalculatorTool, num, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatNumber } from "@/lib/format";
import { decreaseBy, increaseBy, originalBeforeChange, percentChange, percentDifference, percentOf, whatPercent, wholeFromPart, type PercentMode } from "./logic";

const is = (...modes: PercentMode[]) => (v: Values) => modes.includes(str(v, "mode", "of") as PercentMode);

const fields: FieldDef[] = [
  {
    type: "select",
    key: "mode",
    label: "What do you want to find?",
    default: "of",
    width: "full",
    options: [
      { value: "of", label: "What is X% of Y?" },
      { value: "whatPct", label: "X is what percent of Y?" },
      { value: "change", label: "Percentage increase or decrease from A to B" },
      { value: "increase", label: "Increase a number by X%" },
      { value: "decrease", label: "Decrease a number by X%" },
      { value: "difference", label: "Percentage difference between two numbers" },
      { value: "whole", label: "X is Y% of what number?" },
      { value: "reverse", label: "Original value before a % increase or decrease" },
    ],
  },
  // What is X% of Y?
  { type: "number", key: "ofPct", label: "Percentage (X)", default: 15, suffix: "%", showIf: is("of") },
  { type: "number", key: "ofTotal", label: "Of this number (Y)", default: 200, showIf: is("of") },
  // X is what percent of Y?
  { type: "number", key: "xPart", label: "Number (X)", default: 30, showIf: is("whatPct") },
  { type: "number", key: "xWhole", label: "Is what percent of (Y)", default: 200, showIf: is("whatPct") },
  // Percentage change from A to B
  { type: "number", key: "fromVal", label: "Old value (A)", default: 80, showIf: is("change") },
  { type: "number", key: "toVal", label: "New value (B)", default: 100, showIf: is("change") },
  // Increase / decrease a number by X%
  { type: "number", key: "adjValue", label: "Number", default: 200, showIf: is("increase", "decrease") },
  { type: "number", key: "adjPct", label: "Percentage (X)", default: 15, suffix: "%", showIf: is("increase", "decrease") },
  // Percentage difference
  { type: "number", key: "diffA", label: "First number", default: 20, showIf: is("difference") },
  { type: "number", key: "diffB", label: "Second number", default: 30, showIf: is("difference") },
  // X is Y% of what number?
  { type: "number", key: "wholePart", label: "Number (X)", default: 30, showIf: is("whole") },
  { type: "number", key: "wholePct", label: "Is this percentage (Y)", default: 15, suffix: "%", showIf: is("whole") },
  // Original value before a change
  { type: "number", key: "revFinal", label: "Value after the change", default: 230, showIf: is("reverse") },
  { type: "number", key: "revPct", label: "Percentage that was applied", default: 15, suffix: "%", showIf: is("reverse") },
  {
    type: "segmented",
    key: "revDir",
    label: "The value was",
    default: "increase",
    showIf: is("reverse"),
    options: [
      { value: "increase", label: "Increased" },
      { value: "decrease", label: "Decreased" },
    ],
  },
];

/** Up to 6 decimals, no trailing zeros. */
const n = (x: number, decimals = 6) => formatNumber(x, { decimals });
const signed = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${n(Math.abs(x), 4)}%`;

const amount = (label: string, value: number, extra: Partial<CalcOutput> = {}): CalcOutput => ({ label, value, decimals: 6, ...extra });

function compute(v: Values): CalcResult {
  const mode = str(v, "mode", "of") as PercentMode;
  try {
    switch (mode) {
      case "of": {
        const pct = num(v, "ofPct");
        const total = num(v, "ofTotal");
        const r = percentOf(pct, total);
        return {
          outputs: [
            amount(`${n(pct)}% of ${n(total)}`, r, { highlight: true }),
            amount(`${n(total)} plus ${n(pct)}%`, total + r),
            amount(`${n(total)} minus ${n(pct)}%`, total - r),
          ],
          steps: [`${n(pct)}% of ${n(total)} = ${n(pct)} × ${n(total)} ÷ 100`, `= ${n(pct * total)} ÷ 100`, `= ${n(r)}`],
        };
      }
      case "whatPct": {
        const part = num(v, "xPart");
        const whole = num(v, "xWhole");
        const r = whatPercent(part, whole);
        return {
          outputs: [
            { label: `${n(part)} as a percentage of ${n(whole)}`, value: r, format: "percent", decimals: 4, highlight: true },
            amount("As a decimal", part / whole),
          ],
          steps: [`${n(part)} ÷ ${n(whole)} × 100`, `= ${n(part / whole)} × 100`, `= ${n(r, 4)}%`],
        };
      }
      case "change": {
        const from = num(v, "fromVal");
        const to = num(v, "toVal");
        const r = percentChange(from, to);
        const label = r > 0 ? "Percentage increase" : r < 0 ? "Percentage decrease" : "Percentage change";
        const outputs: CalcOutput[] = [
          { label, value: Math.abs(r), format: "percent", decimals: 4, highlight: true, hint: `from ${n(from)} to ${n(to)}` },
          amount(r < 0 ? "Amount of the decrease" : "Amount of the increase", Math.abs(to - from)),
        ];
        if (to !== 0 && r !== 0) outputs.push({ label: `Change needed to get back from ${n(to)} to ${n(from)}`, value: signed(percentChange(to, from)), format: "text" });
        return {
          outputs,
          steps: [`(B − A) ÷ |A| × 100 = (${n(to)} − ${n(from)}) ÷ ${n(Math.abs(from))} × 100`, `= ${n(to - from)} ÷ ${n(Math.abs(from))} × 100`, `= ${signed(r)}`],
          notes: r === 0 ? undefined : ["The percentage depends on which number you start from, so a rise and a fall between the same two numbers are different percentages."],
        };
      }
      case "increase":
      case "decrease": {
        const value = num(v, "adjValue");
        const pct = num(v, "adjPct");
        const up = mode === "increase";
        const r = up ? increaseBy(value, pct) : decreaseBy(value, pct);
        const delta = percentOf(pct, value);
        return {
          outputs: [
            amount(`${n(value)} ${up ? "increased" : "decreased"} by ${n(pct)}%`, r, { highlight: true }),
            amount(up ? "Amount added" : "Amount taken off", delta),
          ],
          steps: [
            `${n(value)} ${up ? "+" : "−"} ${n(pct)}% of ${n(value)}`,
            `= ${n(value)} ${up ? "+" : "−"} ${n(delta)}`,
            `= ${n(r)}`,
            `Shortcut: ${n(value)} × ${n(up ? 1 + pct / 100 : 1 - pct / 100, 8)}`,
          ],
          warning: !up && pct > 100 ? "Taking off more than 100% leaves a negative number." : undefined,
        };
      }
      case "difference": {
        const a = num(v, "diffA");
        const b = num(v, "diffB");
        const r = percentDifference(a, b);
        const mean = (Math.abs(a) + Math.abs(b)) / 2;
        return {
          outputs: [
            { label: "Percentage difference", value: r, format: "percent", decimals: 4, highlight: true },
            amount("Difference between the numbers", Math.abs(a - b)),
            amount("Average of the two numbers", mean),
          ],
          steps: [`|A − B| ÷ ((|A| + |B|) ÷ 2) × 100`, `= ${n(Math.abs(a - b))} ÷ ${n(mean)} × 100`, `= ${n(r, 4)}%`],
          notes: ["Percentage difference treats both numbers equally. If one of them is a starting value, use the percentage increase or decrease option instead."],
        };
      }
      case "whole": {
        const part = num(v, "wholePart");
        const pct = num(v, "wholePct");
        const r = wholeFromPart(part, pct);
        return {
          outputs: [amount(`${n(part)} is ${n(pct)}% of`, r, { highlight: true })],
          steps: [`X ÷ (Y ÷ 100) = ${n(part)} ÷ (${n(pct)} ÷ 100)`, `= ${n(part)} ÷ ${n(pct / 100, 8)}`, `= ${n(r)}`],
        };
      }
      case "reverse": {
        const final = num(v, "revFinal");
        const pct = num(v, "revPct");
        const dir = str(v, "revDir", "increase") === "decrease" ? "decrease" : "increase";
        const r = originalBeforeChange(final, pct, dir);
        return {
          outputs: [
            amount("Original value", r, { highlight: true, hint: `before a ${n(pct)}% ${dir}` }),
            amount(dir === "increase" ? "Amount that was added" : "Amount that was taken off", Math.abs(final - r)),
          ],
          steps: [
            `Original = ${n(final)} ÷ (1 ${dir === "increase" ? "+" : "−"} ${n(pct)} ÷ 100)`,
            `= ${n(final)} ÷ ${n(dir === "increase" ? 1 + pct / 100 : 1 - pct / 100, 8)}`,
            `= ${n(r)}`,
          ],
        };
      }
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "These numbers can't be used together." };
  }
  return { error: "Choose what you want to calculate." };
}

export default function PercentageCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="calculator-percentage-calculator"
      formula={
        <>
          <p>
            <strong>X% of Y</strong> = X × Y ÷ 100. <strong>X as a percent of Y</strong> = X ÷ Y × 100.
          </p>
          <p>
            <strong>Percentage change</strong> = (new − old) ÷ |old| × 100. A positive result is an increase and a negative result is a decrease; the old
            value is the base, so you can&apos;t calculate a change from zero.
          </p>
          <p>
            <strong>Increase or decrease by X%</strong> = number × (1 ± X ÷ 100). <strong>Percentage difference</strong> = |A − B| ÷ ((|A| + |B|) ÷ 2) × 100,
            which compares two values without treating either as the starting point.
          </p>
          <p>
            <strong>Original value</strong> = final ÷ (1 ± X ÷ 100), and <strong>the whole</strong> = X ÷ (Y ÷ 100).
          </p>
        </>
      }
    />
  );
}
