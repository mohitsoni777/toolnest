"use client";

import { CalculatorTool, num, numOrNull, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatNumber } from "@/lib/format";
import { readBody, type BodyLimits, type UnitSystem } from "@/features/calculator/_shared/calculator-p0-1/body";
import { ACTIVITY_LEVELS, FORMULAS, KJ_PER_KCAL, bmr, dailyCalories, formulaSteps, type BmrFormula, type Sex } from "./logic";

const isUs = (v: Values) => str(v, "system") === "us";
const isMetric = (v: Values) => !isUs(v);

const LIMITS: BodyLimits = { minHeightCm: 100, maxHeightCm: 250, minWeightKg: 20, maxWeightKg: 400 };

const fields: FieldDef[] = [
  {
    type: "segmented",
    key: "system",
    label: "Units",
    default: "metric",
    width: "full",
    options: [
      { value: "metric", label: "Metric (cm, kg)" },
      { value: "us", label: "US (ft, in, lb)" },
    ],
  },
  {
    type: "segmented",
    key: "sex",
    label: "Sex",
    default: "male",
    options: [
      { value: "male", label: "Male" },
      { value: "female", label: "Female" },
    ],
  },
  { type: "number", key: "age", label: "Age", default: 30, min: 1, max: 120, step: 1, suffix: "years" },
  { type: "number", key: "heightCm", label: "Height", default: 175, min: 0, max: 250, step: 0.5, suffix: "cm", showIf: isMetric },
  { type: "number", key: "weightKg", label: "Weight", default: 70, min: 0, step: 0.1, suffix: "kg", showIf: isMetric },
  { type: "number", key: "heightFt", label: "Height: feet", default: 5, min: 0, max: 8, step: 1, suffix: "ft", showIf: isUs },
  { type: "number", key: "heightIn", label: "Height: inches", default: 9, min: 0, max: 11.9, step: 0.5, suffix: "in", optional: true, showIf: isUs },
  { type: "number", key: "weightLb", label: "Weight", default: 154, min: 0, step: 0.5, suffix: "lb", showIf: isUs, width: "full" },
  {
    type: "select",
    key: "formula",
    label: "Equation",
    default: "mifflin",
    width: "full",
    options: (Object.keys(FORMULAS) as BmrFormula[]).map((k) => ({ value: k, label: FORMULAS[k].name })),
  },
  {
    type: "select",
    key: "activity",
    label: "Activity level (for daily calories)",
    default: "light",
    width: "full",
    options: ACTIVITY_LEVELS.map((a) => ({ value: a.key, label: a.label })),
  },
];

function compute(v: Values): CalcResult {
  const system: UnitSystem = isUs(v) ? "us" : "metric";
  const sex: Sex = str(v, "sex") === "female" ? "female" : "male";
  const chosen = str(v, "formula");
  const formula: BmrFormula = chosen === "harris-revised" || chosen === "harris-original" ? chosen : "mifflin";
  const activity = ACTIVITY_LEVELS.find((a) => a.key === str(v, "activity")) ?? ACTIVITY_LEVELS[1];
  const age = num(v, "age");
  if (!(age >= 1 && age <= 120)) return { error: "Enter an age between 1 and 120." };
  let m;
  try {
    m = readBody(
      {
        system,
        heightCm: numOrNull(v, "heightCm"),
        heightFt: numOrNull(v, "heightFt"),
        heightIn: numOrNull(v, "heightIn"),
        weightKg: numOrNull(v, "weightKg"),
        weightLb: numOrNull(v, "weightLb"),
      },
      LIMITS,
    );
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Check your height and weight." };
  }
  const result = bmr(formula, sex, m.weightKg, m.heightCm, age);
  if (!(result > 0)) return { error: "These values give a BMR of zero or less, which is not possible. Check your age, height and weight." };
  const info = FORMULAS[formula];
  const daily = dailyCalories(result, activity.factor);
  const shortLevel = activity.label.split(":")[0];

  const outputs: CalcOutput[] = [
    { label: "Basal metabolic rate", value: result, format: "integer", unit: "kcal/day", highlight: true, hint: `${info.shortName}, ${sex}` },
    { label: `Daily calories: ${shortLevel.toLowerCase()}`, value: daily, format: "integer", unit: "kcal/day", hint: `BMR × ${activity.factor}` },
    { label: "BMR in kilojoules", value: result * KJ_PER_KCAL, format: "integer", unit: "kJ/day", hint: "1 kcal = 4.184 kJ" },
    { label: "Energy per hour at rest", value: result / 24, decimals: 1, unit: "kcal/h" },
  ];

  const warnings: string[] = [];
  if (age < 18) warnings.push("These equations were developed for adults, so results for children and teens are unreliable.");
  if (age > 80) warnings.push("The equations are least accurate for people over about 80, because few older adults were in the studies they come from.");

  return {
    outputs,
    warning: warnings.length ? warnings.join(" ") : undefined,
    table: {
      title: "Daily calories at each activity level",
      columns: ["Activity level", "× BMR", "Calories per day"],
      rows: ACTIVITY_LEVELS.map((a) => [a === activity ? `${a.label} (selected)` : a.label, String(a.factor), formatNumber(Math.round(dailyCalories(result, a.factor)), { decimals: 0 })]),
      align: ["left", "right", "right"],
    },
    notes: [
      "BMR is the energy used at complete rest. Daily calories multiply it by an activity factor to estimate the energy you use in a typical day, which is the amount that roughly maintains your current weight.",
      "These are estimates for healthy adults. Individual metabolism can differ by 10% or more because of muscle mass, genetics and health conditions, so treat the numbers as a starting point rather than medical advice.",
    ],
    steps: formulaSteps(formula, sex, m.weightKg, m.heightCm, age),
  };
}

export default function BmrCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="calculator-bmr-calculator"
      formula={
        <>
          <p>
            <strong>Mifflin-St Jeor (1990)</strong>: BMR = 10 × weight (kg) + 6.25 × height (cm) − 5 × age (years) + 5 for men, and − 161 instead of + 5 for women. It was derived from 498 healthy
            adults aged 19 to 78 and is the most widely recommended equation for healthy adults.
          </p>
          <p>
            <strong>Revised Harris-Benedict (Roza and Shizgal, 1984)</strong>: men 88.362 + 13.397 × kg + 4.799 × cm − 5.677 × age; women 447.593 + 9.247 × kg + 3.098 × cm − 4.330 × age.{" "}
            <strong>Original Harris-Benedict (1919)</strong>: men 66.473 + 13.7516 × kg + 5.0033 × cm − 6.755 × age; women 655.0955 + 9.5634 × kg + 1.8496 × cm − 4.6756 × age.
          </p>
          <p>
            Daily calories = BMR × activity factor: 1.2 sedentary, 1.375 lightly active, 1.55 moderately active, 1.725 very active, 1.9 extra active. Kilojoules = kilocalories × 4.184.
          </p>
        </>
      }
    />
  );
}
