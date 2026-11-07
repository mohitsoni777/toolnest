"use client";

import { CalculatorTool, num, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatNumber } from "@/lib/format";
import { trimNumber } from "../../_shared/health-p0-1/units";
import {
  FORMULA_LABEL,
  FORMULAS,
  MAX_REPS,
  checkOneRmInput,
  estimate1rm,
  formulaResults,
  percentOfMax,
  percentTable,
  type OneRmFormula,
} from "./logic";

const fields: FieldDef[] = [
  {
    type: "number",
    key: "weight",
    label: "Weight lifted",
    default: 100,
    min: 1,
    max: 1500,
    units: [
      { value: "kg", label: "kg" },
      { value: "lb", label: "lb" },
    ],
  },
  {
    type: "number",
    key: "reps",
    label: "Repetitions",
    default: 5,
    min: 1,
    max: MAX_REPS,
    step: 1,
    suffix: "reps",
    hint: "Reps done with good form, close to failure. Estimates are best for 2 to 10 reps.",
  },
  {
    type: "select",
    key: "formula",
    label: "Formula",
    default: "epley",
    width: "full",
    options: [
      { value: "epley", label: "Epley (weight × (1 + reps ÷ 30))" },
      { value: "brzycki", label: "Brzycki (weight × 36 ÷ (37 − reps))" },
      { value: "average", label: "Average of all 7 formulas" },
      ...FORMULAS.filter((f) => f.id !== "epley" && f.id !== "brzycki").map((f) => ({ value: f.id, label: f.label })),
    ],
  },
  {
    type: "segmented",
    key: "round",
    label: "Round training weights to the nearest",
    default: "2.5",
    width: "full",
    options: [
      { value: "0", label: "Exact" },
      { value: "1", label: "1" },
      { value: "2.5", label: "2.5" },
      { value: "5", label: "5" },
    ],
  },
];

function formulaOf(v: Values): OneRmFormula {
  const f = str(v, "formula", "epley");
  return f === "average" || FORMULAS.some((x) => x.id === f) ? (f as OneRmFormula) : "epley";
}

function compute(v: Values): CalcResult {
  const weight = num(v, "weight", 0);
  const reps = num(v, "reps", 0);
  const problem = checkOneRmInput(weight, reps);
  if (problem) return { error: problem };

  const unit = str(v, "weightUnit", "kg") === "lb" ? "lb" : "kg";
  const formula = formulaOf(v);
  const step = Number(str(v, "round", "2.5")) || 0;
  const oneRm = estimate1rm(weight, reps, formula);
  const all = formulaResults(weight, reps);
  const values = all.map((r) => r.value);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const d = (x: number) => trimNumber(x, 1);

  const stepsText: string[] =
    reps === 1
      ? ["With one repetition, the weight you lifted is your one-rep max."]
      : formula === "epley"
        ? [`1RM = ${d(weight)} × (1 + ${reps} ÷ 30) = ${d(oneRm)} ${unit}`]
        : formula === "brzycki"
          ? [`1RM = ${d(weight)} × 36 ÷ (37 − ${reps}) = ${d(oneRm)} ${unit}`]
          : formula === "average"
            ? [`Seven formulas give ${all.map((r) => `${r.label} ${d(r.value)}`).join(", ")}`, `Average = ${d(oneRm)} ${unit}`]
            : [`${FORMULA_LABEL[formula]} formula: 1RM = ${d(oneRm)} ${unit}`];

  return {
    warning:
      reps > 10
        ? "Estimates from sets of more than 10 reps vary a lot between formulas and between people. For a more reliable number, use a heavy set of 2 to 6 reps."
        : undefined,
    outputs: [
      { label: "Estimated one-rep max", value: oneRm, format: "number", decimals: 1, unit, highlight: true, hint: `${FORMULA_LABEL[formula]}${reps === 1 ? " (1 rep = your max)" : ""}` },
      { label: "Range across formulas", value: `${d(lo)}–${d(hi)} ${unit}`, format: "text", hint: "Lowest to highest of the 7 formulas" },
      { label: "Your set as a share of 1RM", value: percentOfMax(weight, oneRm), format: "percent", decimals: 0, hint: `${reps} rep${reps === 1 ? "" : "s"} at ${d(weight)} ${unit}` },
    ],
    charts: [
      {
        type: "bar",
        title: `Estimated 1RM by formula (${unit})`,
        format: "number",
        data: all.map((r) => ({ label: r.label, value: Math.round(r.value * 10) / 10, color: r.id === formula ? "#2563eb" : "#a1a1aa" })),
      },
    ],
    table: {
      title: `Training weights by percentage of your 1RM (${unit})`,
      columns: ["% of 1RM", `Weight (${unit})`, "≈ Max reps", "Typical use"],
      rows: percentTable(oneRm, formula, step).map((r) => [`${r.percent}%`, step > 0 ? trimNumber(r.weight, 2) : formatNumber(r.weight, { decimals: 1 }), r.reps, r.use]),
      align: ["left", "right", "right", "left"],
    },
    steps: stepsText,
    notes: [
      "Use a set taken to, or very near, failure with strict form. Stopping well short of failure makes the estimate too low.",
      "Estimates are most reliable for 2 to 6 reps and big lifts like the squat, bench press and deadlift. They are less reliable for isolation exercises and machines.",
      "Testing a true one-rep max is hard on the body. Do it only after a thorough warm-up, with a spotter or safety bars, and only if you are experienced. An estimate from a heavy set is a safer choice.",
      "General fitness information, not medical advice. If you have an injury or a medical condition, check with a doctor before lifting heavy.",
    ],
  };
}

export default function OneRepMaxCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="one-rep-max-calculator"
      formula={
        <>
          <p>Each formula estimates your one-rep max (1RM) from the weight (w) and the repetitions (r) you completed:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Epley: w × (1 + r ÷ 30)</li>
            <li>Brzycki: w × 36 ÷ (37 − r)</li>
            <li>Lander: 100 × w ÷ (101.3 − 2.67123 × r)</li>
            <li>Lombardi: w × r<sup>0.10</sup></li>
            <li>Mayhew: 100 × w ÷ (52.2 + 41.9 × e<sup>−0.055 r</sup>)</li>
            <li>O&apos;Conner: w × (1 + 0.025 × r)</li>
            <li>Wathan: 100 × w ÷ (48.8 + 53.8 × e<sup>−0.075 r</sup>)</li>
          </ul>
          <p>
            With one repetition, your 1RM is the weight itself. The percentage table multiplies your 1RM by each percentage. The repetitions column inverts the
            Epley and Brzycki formulas (r = 30 × (1 ÷ p − 1) and r = 37 − 36 × p, where p is the fraction of 1RM), using the formula you chose or the average of
            both.
          </p>
        </>
      }
    />
  );
}
