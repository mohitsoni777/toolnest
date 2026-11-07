"use client";

import { CalculatorTool, numOrNull, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatNumber } from "@/lib/format";
import { NOT_MEDICAL_NOTE } from "../../_shared/health-p0-1/copy";
import { ageField, heightFields, readHeightCm, readSex, readWeightKg, sexField, systemOf, unitSystemField, weightFields } from "../../_shared/health-p0-1/fields";
import { kgIn, trimNumber, weightUnit } from "../../_shared/health-p0-1/units";
import { FORMULA_LABELS, calculateBmr, checkBmrInput, type BmrFormula, type BmrInput } from "./logic";

const fields: FieldDef[] = [
  unitSystemField,
  sexField,
  ageField({ default: 30, min: 10, max: 100 }),
  ...heightFields(),
  ...weightFields("weight", {
    label: "Weight",
    metric: { default: 70, min: 25, max: 500, step: 0.5 },
    imperial: { default: 154, min: 55, max: 1100, step: 1 },
  }),
  {
    type: "select",
    key: "formula",
    label: "Formula",
    default: "mifflin",
    width: "full",
    options: [
      { value: "mifflin", label: "Mifflin–St Jeor (recommended)" },
      { value: "harris", label: "Revised Harris–Benedict" },
      { value: "katch", label: "Katch–McArdle (needs body fat %)" },
      { value: "cunningham", label: "Cunningham (needs body fat %)" },
    ],
  },
  {
    type: "number",
    key: "bodyFat",
    label: "Body fat (optional)",
    default: null,
    min: 3,
    max: 70,
    step: 0.5,
    suffix: "%",
    optional: true,
    width: "full",
    hint: "Only the Katch–McArdle and Cunningham formulas use it. Not sure? The Body Fat Percentage Calculator can estimate it from tape measurements.",
  },
];

const SHORT: Record<BmrFormula, string> = { mifflin: "Mifflin", harris: "Harris", katch: "Katch", cunningham: "Cunningham" };

function formulaOf(v: Values): BmrFormula {
  const f = str(v, "formula", "mifflin");
  return f === "harris" || f === "katch" || f === "cunningham" ? f : "mifflin";
}

function steps(i: BmrInput, bmr: number, leanKg: number | null): string[] {
  const n = (x: number) => trimNumber(x, 2);
  switch (i.formula) {
    case "mifflin": {
      const c = i.sex === "male" ? 5 : -161;
      const sign = c < 0 ? "−" : "+";
      return [`BMR = 10 × ${n(i.weightKg)} + 6.25 × ${n(i.heightCm)} − 5 × ${n(i.ageYears)} ${sign} ${Math.abs(c)}`, `BMR = ${n(10 * i.weightKg)} + ${n(6.25 * i.heightCm)} − ${n(5 * i.ageYears)} ${sign} ${Math.abs(c)} = ${n(bmr)} kcal/day`];
    }
    case "harris":
      return i.sex === "male"
        ? [`BMR = 88.362 + 13.397 × ${n(i.weightKg)} + 4.799 × ${n(i.heightCm)} − 5.677 × ${n(i.ageYears)}`, `BMR = ${n(bmr)} kcal/day`]
        : [`BMR = 447.593 + 9.247 × ${n(i.weightKg)} + 3.098 × ${n(i.heightCm)} − 4.330 × ${n(i.ageYears)}`, `BMR = ${n(bmr)} kcal/day`];
    case "katch":
      return [`Lean mass = ${n(i.weightKg)} × (1 − ${n(i.bodyFatPct ?? 0)} ÷ 100) = ${n(leanKg ?? 0)} kg`, `BMR = 370 + 21.6 × ${n(leanKg ?? 0)} = ${n(bmr)} kcal/day`];
    case "cunningham":
      return [`Lean mass = ${n(i.weightKg)} × (1 − ${n(i.bodyFatPct ?? 0)} ÷ 100) = ${n(leanKg ?? 0)} kg`, `BMR = 500 + 22 × ${n(leanKg ?? 0)} = ${n(bmr)} kcal/day`];
  }
}

function compute(v: Values): CalcResult {
  const heightCm = readHeightCm(v);
  const weightKg = readWeightKg(v);
  const age = numOrNull(v, "age");
  if (heightCm === null || weightKg === null || age === null) return { error: "Enter your age, height and weight." };

  const input: BmrInput = { sex: readSex(v), weightKg, heightCm, ageYears: age, bodyFatPct: numOrNull(v, "bodyFat"), formula: formulaOf(v) };
  const problem = checkBmrInput(input);
  if (problem) return { error: problem };

  const system = systemOf(v);
  const r = calculateBmr(input);
  const available = r.all.filter((x) => x.bmr !== null);
  const values = available.map((x) => x.bmr as number);
  const lo = Math.round(Math.min(...values));
  const hi = Math.round(Math.max(...values));

  return {
    warning: r.isMinor ? "BMR equations were developed for adults. For ages 10 to 17 the result is only a rough guide." : undefined,
    outputs: [
      { label: "Basal metabolic rate", value: r.bmr, format: "integer", unit: "kcal/day", highlight: true, hint: `${FORMULA_LABELS[r.formula]} formula` },
      { label: "Per hour", value: r.perHour, format: "number", decimals: 1, unit: "kcal/h" },
      { label: "In kilojoules", value: r.kilojoules, format: "integer", unit: "kJ/day" },
      ...(r.leanMassKg !== null
        ? [{ label: "Lean body mass", value: kgIn(r.leanMassKg, system), format: "number" as const, decimals: 1, unit: weightUnit(system) }]
        : []),
      { label: "Range across formulas", value: lo === hi ? `${formatNumber(lo)} kcal/day` : `${formatNumber(lo)}–${formatNumber(hi)} kcal/day`, format: "text", hint: `${available.length} formula${available.length === 1 ? "" : "s"} compared` },
    ],
    charts: [
      {
        type: "bar",
        title: "BMR by formula (kcal/day)",
        format: "number",
        data: available.map((x) => ({ label: SHORT[x.formula], value: Math.round(x.bmr as number), color: x.formula === r.formula ? "#2563eb" : "#a1a1aa" })),
      },
    ],
    table: {
      title: "Daily calories at each activity level (BMR × multiplier)",
      columns: ["Activity level", "Multiplier", "Calories per day"],
      rows: r.byActivity.map((a) => [`${a.level.label} — ${a.level.hint}`, `× ${a.level.factor}`, formatNumber(Math.round(a.calories))]),
      align: ["left", "right", "right"],
    },
    steps: steps(input, r.bmr, r.leanMassKg),
    notes: [
      "BMR is the energy you burn at complete rest. To plan how much to eat, multiply it by an activity factor (table above) or use the TDEE Calculator.",
      "These equations are population averages. Muscle mass, genetics, hormones, medications and recent dieting can move your real figure by 10% or more.",
      NOT_MEDICAL_NOTE,
    ],
  };
}

export default function BmrCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="bmr-calculator"
      formula={
        <>
          <p>
            Mifflin–St Jeor (1990): BMR = 10 × weight (kg) + 6.25 × height (cm) − 5 × age (years) + 5 for men, or − 161 for women. Reviews have found it the
            most reliable of the common equations for healthy adults.
          </p>
          <p>
            Revised Harris–Benedict (Roza and Shizgal, 1984): men 88.362 + 13.397 × kg + 4.799 × cm − 5.677 × age; women 447.593 + 9.247 × kg + 3.098 × cm
            − 4.330 × age.
          </p>
          <p>
            Katch–McArdle: BMR = 370 + 21.6 × lean body mass (kg). Cunningham: BMR = 500 + 22 × lean body mass (kg). Lean body mass is body weight × (1 − body
            fat %). These two can suit very lean or muscular people better, but need an accurate body fat figure.
          </p>
          <p>The activity table multiplies BMR by the standard factors 1.2, 1.375, 1.55, 1.725 and 1.9. One kilocalorie is 4.184 kilojoules.</p>
        </>
      }
    />
  );
}
