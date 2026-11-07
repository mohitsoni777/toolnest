"use client";

import { CalculatorTool, numOrNull, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatNumber } from "@/lib/format";
import { NOT_MEDICAL_NOTE } from "../../_shared/health-p0-1/copy";
import { activityField, readWeightKg, systemOf, unitSystemField, weightFields } from "../../_shared/health-p0-1/fields";
import { ACTIVITY_LEVELS, activityIndex, type ProteinGoal } from "../../_shared/health-p0-1/formulas";
import { kgIn, trimNumber } from "../../_shared/health-p0-1/units";
import { GOALS, calculateProtein, checkProteinInput, type ProteinInput } from "./logic";

const fields: FieldDef[] = [
  unitSystemField,
  ...weightFields("weight", {
    label: "Body weight",
    metric: { default: 70, min: 30, max: 300, step: 0.5 },
    imperial: { default: 154, min: 66, max: 660, step: 1 },
  }),
  activityField({ default: "moderate" }),
  {
    type: "select",
    key: "goal",
    label: "Goal",
    default: "maintain",
    width: "full",
    options: GOALS.map((g) => ({ value: g.id, label: g.label })),
  },
  { type: "number", key: "meals", label: "Meals per day", default: 4, min: 1, max: 8, step: 1 },
  { type: "number", key: "kcal", label: "Daily calories (optional)", default: null, optional: true, min: 800, max: 8000, suffix: "kcal", hint: "Shows protein as a share of your calories." },
  { type: "toggle", key: "older", label: "I am 65 or older", default: false, width: "full", hint: "Older adults are advised at least 1.2 g of protein per kg to protect muscle." },
];

function goalOf(v: Values): ProteinGoal {
  const g = str(v, "goal", "maintain");
  return g === "lose" || g === "build" || g === "endurance" ? g : "maintain";
}

function compute(v: Values): CalcResult {
  const weightKg = readWeightKg(v);
  const meals = numOrNull(v, "meals");
  if (weightKg === null || meals === null) return { error: "Enter your weight and how many meals you eat a day." };
  const input: ProteinInput = {
    weightKg,
    activity: activityIndex(str(v, "activity", "moderate")),
    goal: goalOf(v),
    olderAdult: Boolean(v.older),
    meals,
    dailyKcal: numOrNull(v, "kcal"),
  };
  const problem = checkProteinInput(input);
  if (problem) return { error: problem };

  const system = systemOf(v);
  const r = calculateProtein(input);
  const goalLabel = GOALS.find((g) => g.id === input.goal)?.short ?? "";
  const level = ACTIVITY_LEVELS[input.activity];
  const shownWeight = trimNumber(kgIn(weightKg, system), 1);

  return {
    outputs: [
      { label: "Daily protein target", value: r.grams, format: "integer", unit: "g/day", highlight: true, hint: `Practical range ${r.low}–${r.high} g` },
      system === "imperial"
        ? { label: "Per pound of body weight", value: r.perLb, format: "number", decimals: 2, unit: "g/lb", hint: `${trimNumber(r.rate.perKg, 2)} g per kg` }
        : { label: "Per kilogram of body weight", value: r.rate.perKg, format: "number", decimals: 2, unit: "g/kg", hint: `${trimNumber(r.perLb, 2)} g per lb` },
      { label: `Per meal (${input.meals} meal${input.meals === 1 ? "" : "s"})`, value: r.perMeal, format: "integer", unit: "g", hint: "Spread evenly through the day" },
      {
        label: "Calories from protein",
        value: r.proteinKcal,
        format: "integer",
        unit: "kcal",
        hint: r.kcalShare !== null ? `${trimNumber(r.kcalShare, 1)}% of your daily calories` : "4 kcal per gram",
      },
      { label: "RDA minimum (0.8 g/kg)", value: r.rdaGrams, format: "integer", unit: "g/day", hint: "Prevents deficiency; not a target for active people" },
    ],
    charts: [
      {
        type: "bar",
        title: `Daily protein by goal at "${level.label}" (g)`,
        format: "number",
        data: [
          { label: "RDA min", value: r.rdaGrams, color: "#d4d4d8" },
          ...r.byGoal.map((g) => ({ label: g.short, value: g.grams, color: g.goal === input.goal ? "#2563eb" : "#a1a1aa" })),
        ],
      },
    ],
    table: {
      title: `Your target by activity level (${goalLabel.toLowerCase()})`,
      columns: ["Activity level", "g per kg", "g per day"],
      rows: r.byActivity.map((a) => [a.activity === input.activity ? `${ACTIVITY_LEVELS[a.activity].label} (you)` : ACTIVITY_LEVELS[a.activity].label, trimNumber(a.perKg, 2), formatNumber(a.grams)]),
      align: ["left", "right", "right"],
    },
    steps: [
      `Protein per kg for "${goalLabel}" at "${level.label}"${input.olderAdult ? ", raised to the older-adult minimum" : ""} = ${trimNumber(r.rate.perKg, 2)} g/kg`,
      `Daily target = ${trimNumber(r.rate.perKg, 2)} g/kg × ${trimNumber(weightKg, 1)} kg${system === "imperial" ? ` (${shownWeight} lb)` : ""} = ${r.grams} g`,
      `Per meal = ${r.grams} g ÷ ${input.meals} = ${r.perMeal} g`,
      `Calories from protein = ${r.grams} g × 4 kcal = ${formatNumber(r.proteinKcal)} kcal`,
    ],
    notes: [
      "The RDA of 0.8 g per kg is the amount that prevents deficiency in most healthy adults. People who train, diet or are older usually do better with more.",
      "Research suggests spreading protein over three to five meals, each with roughly 0.25 to 0.4 g per kg (about 20 to 40 g), rather than eating most of it at one sitting.",
      "Healthy adults tolerate the intakes shown here well. If you have kidney disease or another medical condition, ask your doctor before raising protein.",
      NOT_MEDICAL_NOTE,
    ],
  };
}

export default function ProteinIntakeCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="protein-intake-calculator"
      formula={
        <>
          <p>Daily protein = grams per kg × body weight in kg. The grams per kg value comes from your goal and activity level:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Maintain: 0.8 g/kg when sedentary (the RDA), rising to 1.6 g/kg for very active people.</li>
            <li>Lose fat: 1.2 to 2.2 g/kg, because more protein helps keep lean mass in a calorie deficit.</li>
            <li>Build muscle: 1.4 to 2.2 g/kg. Studies find gains level off near 1.6 g/kg, with about 2.2 g/kg as the top of the range.</li>
            <li>Endurance: 1.0 to 1.8 g/kg, in line with sports nutrition position stands.</li>
          </ul>
          <p>
            The practical range is 0.2 g/kg either side of the target (never below 0.8 g/kg). Turning on the 65-and-older option raises the target to at least
            1.2 g/kg and the lower end of the range to 1.0 g/kg.
          </p>
        </>
      }
    />
  );
}
