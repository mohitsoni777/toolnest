"use client";

import { CalculatorTool, numOrNull, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { NOT_MEDICAL_NOTE } from "../../_shared/health-p0-1/copy";
import {
  ageField,
  heightFields,
  lengthFields,
  readHeightCm,
  readLengthCm,
  readSex,
  readWeightKg,
  sexField,
  systemOf,
  unitSystemField,
  weightFields,
} from "../../_shared/health-p0-1/fields";
import { cmToIn, kgIn, trimNumber, weightUnit } from "../../_shared/health-p0-1/units";
import { FAT_CATEGORIES, calculateBodyFat, checkBodyFatInput, type BodyFatInput } from "./logic";

const isFemale = (v: Values): boolean => readSex(v) === "female";

const fields: FieldDef[] = [
  unitSystemField,
  sexField,
  ageField({ label: "Age (optional)", default: 30, optional: true, min: 15, max: 100, hint: "With your weight, adds a BMI-based second estimate." }),
  ...heightFields({ defaultCm: 180, defaultFt: 5, defaultIn: 11 }),
  ...lengthFields("neck", {
    label: "Neck circumference",
    hint: "Just below the larynx (Adam's apple), tape sloping slightly down at the front.",
    metric: { default: 38, min: 20, max: 80, step: 0.5 },
    imperial: { default: 15, min: 8, max: 31, step: 0.25 },
  }),
  ...lengthFields("waist", {
    label: "Waist circumference",
    hint: "Men: at the navel. Women: at the narrowest point, usually just above the navel. Relaxed, after breathing out.",
    metric: { default: 85, min: 40, max: 220, step: 0.5 },
    imperial: { default: 33.5, min: 16, max: 87, step: 0.25 },
  }),
  ...lengthFields("hip", {
    label: "Hip circumference",
    hint: "At the widest point of the buttocks.",
    showIf: isFemale,
    metric: { default: 98, min: 50, max: 220, step: 0.5 },
    imperial: { default: 38.5, min: 20, max: 87, step: 0.25 },
  }),
  ...weightFields("weight", {
    label: "Weight (optional)",
    optional: true,
    hint: "Adds fat mass and lean mass.",
    metric: { default: 80, min: 25, max: 500, step: 0.5 },
    imperial: { default: 176, min: 55, max: 1100, step: 1 },
  }),
];

function compute(v: Values): CalcResult {
  const sex = readSex(v);
  const heightCm = readHeightCm(v);
  const neckCm = readLengthCm(v, "neck");
  const waistCm = readLengthCm(v, "waist");
  if (heightCm === null || neckCm === null || waistCm === null) return { error: "Enter your height, neck and waist measurements." };
  const input: BodyFatInput = {
    sex,
    heightCm,
    neckCm,
    waistCm,
    hipCm: sex === "female" ? readLengthCm(v, "hip") : null,
    weightKg: readWeightKg(v),
    ageYears: numOrNull(v, "age"),
  };
  const problem = checkBodyFatInput(input);
  if (problem) return { error: problem };

  const system = systemOf(v);
  const unit = weightUnit(system);
  const r = calculateBodyFat(input);
  const who = sex === "male" ? "men" : "women";
  const pct = trimNumber(r.percent, 1);

  const hasMass = r.fatMassKg !== null && r.leanMassKg !== null;
  const gap = r.bmiEstimate === null ? 0 : Math.abs(r.bmiEstimate - r.percent);

  const waistIn = cmToIn(waistCm);
  const neckIn = cmToIn(neckCm);
  const heightIn = cmToIn(heightCm);
  const hipIn = input.hipCm === null ? 0 : cmToIn(input.hipCm);
  const t = (x: number) => trimNumber(x, 1);

  return {
    warning: r.belowEssential
      ? `This is below the essential fat range for ${who} (${sex === "male" ? "2" : "10"}%). Check your measurements: a very low body fat percentage can be unhealthy.`
      : undefined,
    outputs: [
      { label: "Body fat", value: r.percent, format: "percent", decimals: 1, highlight: true, hint: `${r.category.label} range for ${who}` },
      { label: "Category (ACE)", value: `${r.category.label} (${r.category.range})`, format: "text" },
      ...(hasMass
        ? [
            { label: "Fat mass", value: kgIn(r.fatMassKg as number, system), format: "number" as const, decimals: 1, unit },
            { label: "Lean mass", value: kgIn(r.leanMassKg as number, system), format: "number" as const, decimals: 1, unit, hint: "Muscle, bone, organs and water" },
          ]
        : []),
      ...(r.bmiEstimate !== null
        ? [{ label: "BMI-based estimate", value: r.bmiEstimate, format: "percent" as const, decimals: 1, hint: "Deurenberg formula, for comparison" }]
        : []),
    ],
    charts: hasMass
      ? [
          {
            type: "donut",
            title: "Body composition",
            format: "number",
            data: [
              { label: `Fat mass (${unit})`, value: Math.round(kgIn(r.fatMassKg as number, system) * 10) / 10, color: "#f59e0b" },
              { label: `Lean mass (${unit})`, value: Math.round(kgIn(r.leanMassKg as number, system) * 10) / 10, color: "#2563eb" },
            ],
            centerLabel: "Body fat",
            centerValue: `${pct}%`,
          },
        ]
      : undefined,
    table: {
      title: `Body fat categories for ${who} (ACE)`,
      columns: ["Category", "Body fat"],
      rows: FAT_CATEGORIES[sex].map((c) => [c.id === r.category.id ? `${c.label} (you)` : c.label, c.range]),
      align: ["left", "right"],
    },
    steps:
      sex === "male"
        ? [
            `Height ${t(heightIn)} in, neck ${t(neckIn)} in, waist ${t(waistIn)} in (centimeters ÷ 2.54)`,
            `Body fat % = 86.010 × log10(${t(waistIn)} − ${t(neckIn)}) − 70.041 × log10(${t(heightIn)}) + 36.76 = ${pct}%`,
          ]
        : [
            `Height ${t(heightIn)} in, neck ${t(neckIn)} in, waist ${t(waistIn)} in, hip ${t(hipIn)} in (centimeters ÷ 2.54)`,
            `Body fat % = 163.205 × log10(${t(waistIn)} + ${t(hipIn)} − ${t(neckIn)}) − 97.684 × log10(${t(heightIn)}) − 78.387 = ${pct}%`,
          ],
    notes: [
      "Measure in the morning, relaxed and without pulling the tape tight. Take each measurement two or three times and use the average.",
      "The Navy method is usually within a few percentage points of lab methods such as DEXA, but it can be off by more for very lean, very muscular or very large bodies. Use it to track change over weeks rather than as an exact figure.",
      ...(gap > 5 ? [`The BMI-based estimate differs from the tape estimate by ${trimNumber(gap, 1)} points. BMI cannot see muscle, so the tape result is usually the more informative one for lean or muscular people.`] : []),
      NOT_MEDICAL_NOTE,
    ],
  };
}

export default function BodyFatPercentageCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="body-fat-percentage-calculator"
      formula={
        <>
          <p>
            US Navy method (Hodgdon and Beckett), with lengths in inches. Men: body fat % = 86.010 × log10(waist − neck) − 70.041 × log10(height) + 36.76.
            Women: body fat % = 163.205 × log10(waist + hip − neck) − 97.684 × log10(height) − 78.387. Centimeters are converted to inches first, so the
            result is the same in either unit system.
          </p>
          <p>Fat mass = weight × body fat %, and lean mass = weight − fat mass.</p>
          <p>
            The BMI-based estimate uses Deurenberg&apos;s adult equation: body fat % = 1.20 × BMI + 0.23 × age − 10.8 × (1 for men, 0 for women) − 5.4. Categories
            are the American Council on Exercise ranges.
          </p>
        </>
      }
    />
  );
}
