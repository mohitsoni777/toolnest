"use client";

import { CalculatorTool, numOrNull, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatNumber } from "@/lib/format";
import { NOT_MEDICAL_NOTE } from "../../_shared/health-p0-1/copy";
import {
  activityField,
  ageField,
  heightFields,
  readHeightCm,
  readSex,
  readWeightKg,
  sexFieldWhen,
  systemOf,
  unitSystemField,
  weightFields,
} from "../../_shared/health-p0-1/fields";
import { BMR_FORMULA_LABELS, type ActivityId, type BmrFormula } from "../../_shared/health-p0-1/formulas";
import { trimNumber } from "../../_shared/health-p0-1/units";
import { calculateTdee, checkTdeeInput, type TdeeInput } from "./logic";

const isCalc = (v: Values): boolean => str(v, "source", "calc") !== "known";
const isKnown = (v: Values): boolean => !isCalc(v);

const fields: FieldDef[] = [
  unitSystemField,
  {
    type: "segmented",
    key: "source",
    label: "Starting point",
    default: "calc",
    width: "full",
    options: [
      { value: "calc", label: "Calculate BMR from my stats" },
      { value: "known", label: "I know my BMR" },
    ],
  },
  sexFieldWhen(isCalc),
  ageField({ default: 30, min: 10, max: 100, showIf: isCalc }),
  ...heightFields({ showIf: isCalc }),
  ...weightFields("weight", {
    label: "Weight",
    showIf: isCalc,
    metric: { default: 70, min: 25, max: 500, step: 0.5 },
    imperial: { default: 154, min: 55, max: 1100, step: 1 },
  }),
  {
    type: "select",
    key: "formula",
    label: "BMR formula",
    default: "mifflin",
    width: "full",
    showIf: isCalc,
    options: [
      { value: "mifflin", label: "Mifflin–St Jeor (recommended)" },
      { value: "harris", label: "Revised Harris–Benedict" },
      { value: "katch", label: "Katch–McArdle (needs body fat %)" },
    ],
  },
  {
    type: "number",
    key: "bodyFat",
    label: "Body fat",
    default: 20,
    min: 3,
    max: 70,
    step: 0.5,
    suffix: "%",
    width: "full",
    hint: "Katch–McArdle uses lean body mass. The Body Fat Percentage Calculator can estimate it.",
    showIf: (v) => isCalc(v) && str(v, "formula", "mifflin") === "katch",
  },
  { type: "number", key: "bmr", label: "Your BMR", default: 1650, min: 500, max: 4500, suffix: "kcal/day", width: "full", showIf: isKnown, hint: "From a lab test, a smart scale or the BMR Calculator." },
  activityField(),
];

const SHORT_LEVEL: Record<ActivityId, string> = { sedentary: "Sedentary", light: "Light", moderate: "Moderate", active: "Very", extra: "Extra" };

function formulaOf(v: Values): BmrFormula {
  const f = str(v, "formula", "mifflin");
  return f === "harris" || f === "katch" ? f : "mifflin";
}

function compute(v: Values): CalcResult {
  const source = isKnown(v) ? "known" : "calc";
  const input: TdeeInput = {
    source,
    knownBmr: numOrNull(v, "bmr"),
    sex: readSex(v),
    weightKg: readWeightKg(v) ?? 0,
    heightCm: readHeightCm(v) ?? 0,
    ageYears: numOrNull(v, "age") ?? 0,
    bodyFatPct: numOrNull(v, "bodyFat"),
    formula: formulaOf(v),
    activity: str(v, "activity", "light") as ActivityId,
    system: systemOf(v),
  };
  const problem = checkTdeeInput(input);
  if (problem) return { error: problem };

  const r = calculateTdee(input);
  const n = (x: number) => formatNumber(Math.round(x));
  const signed = (x: number) => (Math.round(x) === 0 ? "—" : `${x > 0 ? "+" : "−"}${n(Math.abs(x))}`);
  const bmrLabel = source === "known" ? "entered" : BMR_FORMULA_LABELS[input.formula];

  return {
    warning:
      r.tdee < 1200
        ? "This maintenance estimate is under 1,200 kcal a day, which is unusually low. Check your inputs, and talk to a health professional before eating less."
        : undefined,
    outputs: [
      { label: "Maintenance calories (TDEE)", value: r.tdee, format: "integer", unit: "kcal/day", highlight: true, hint: `${r.level.label}: BMR × ${r.level.factor}` },
      { label: "BMR", value: r.bmr, format: "integer", unit: "kcal/day", hint: source === "known" ? "As entered" : `${bmrLabel} formula` },
      { label: "Activity multiplier", value: `× ${r.level.factor}`, format: "text", hint: r.level.hint },
      { label: "Burned above resting", value: r.tdee - r.bmr, format: "integer", unit: "kcal/day", hint: "Movement, exercise and digesting food" },
    ],
    charts: [
      {
        type: "bar",
        title: "Daily calories by activity level (kcal)",
        format: "number",
        data: r.byActivity.map((a) => ({ label: SHORT_LEVEL[a.level.id], value: Math.round(a.calories), color: a.level.id === r.level.id ? "#2563eb" : "#a1a1aa" })),
      },
    ],
    table: {
      title: "Calories for common goals",
      columns: ["Goal", "Calories per day", "vs. maintenance"],
      rows: r.goals.map((g) => [g.label, `${n(g.calories)}${g.belowFloor ? " ⚠" : ""}`, signed(g.difference)]),
      align: ["left", "right", "right"],
    },
    steps: [
      `BMR (${bmrLabel}) = ${trimNumber(r.bmr, 1)} kcal/day`,
      `TDEE = BMR × activity factor = ${trimNumber(r.bmr, 1)} × ${r.level.factor} = ${trimNumber(r.tdee, 1)} kcal/day`,
    ],
    notes: [
      "Maintenance means your weight stays steady on average. Weigh yourself regularly for two to three weeks while eating at this level, then adjust by 100–200 kcal if your weight drifts.",
      "The multipliers are broad averages and most people overestimate how active they are, so choose the lower level if you are between two.",
      `⚠ marks targets below ${n(r.floor)} kcal a day, which is generally not advised without medical supervision. Targets use about 7,700 kcal per kg of body weight (3,500 kcal per lb), a rule of thumb that overstates long-term changes as your metabolism adapts.`,
      NOT_MEDICAL_NOTE,
    ],
  };
}

export default function TdeeCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="tdee-calculator"
      formula={
        <>
          <p>TDEE = BMR × activity factor. It covers resting energy, movement, exercise and the energy used to digest food.</p>
          <p>
            Activity factors: sedentary 1.2, lightly active 1.375, moderately active 1.55, very active 1.725 and extra active 1.9. BMR comes from the
            Mifflin–St Jeor equation by default (10 × kg + 6.25 × cm − 5 × age + 5 for men, − 161 for women), or from the revised Harris–Benedict or
            Katch–McArdle (370 + 21.6 × lean mass in kg) formulas.
          </p>
          <p>
            Goal rows add or subtract the calories needed for a steady weekly change: kg per week × 7,700 ÷ 7 per day, which is 550 kcal a day for 0.5 kg a
            week.
          </p>
        </>
      }
    />
  );
}
