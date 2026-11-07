"use client";

import { CalculatorTool, numOrNull, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatNumber } from "@/lib/format";
import { NOT_MEDICAL_NOTE } from "../../_shared/health-p0-1/copy";
import { activityField, readWeightKg, systemOf, unitSystemField, weightFields } from "../../_shared/health-p0-1/fields";
import { ACTIVITY_LEVELS, activityIndex } from "../../_shared/health-p0-1/formulas";
import { trimNumber } from "../../_shared/health-p0-1/units";
import { ACTIVITY_MINUTES, SCHEDULE, calculateWater, checkWaterInput, mlToFlOz, mlToLiters, type Climate, type Situation, type WaterInput } from "./logic";

const fields: FieldDef[] = [
  unitSystemField,
  ...weightFields("weight", {
    label: "Body weight",
    metric: { default: 70, min: 20, max: 300, step: 0.5 },
    imperial: { default: 154, min: 44, max: 660, step: 1 },
  }),
  activityField({ default: "moderate" }),
  {
    type: "number",
    key: "minutes",
    label: "Exercise per day (optional)",
    default: null,
    optional: true,
    min: 0,
    max: 600,
    suffix: "min",
    hint: `Leave blank to use a typical amount for your activity level (${ACTIVITY_MINUTES.join(", ")} minutes).`,
  },
  {
    type: "select",
    key: "climate",
    label: "Climate",
    default: "temperate",
    options: [
      { value: "temperate", label: "Temperate or air-conditioned" },
      { value: "hot", label: "Hot or humid (+10%)" },
      { value: "veryhot", label: "Very hot (+20%)" },
    ],
  },
  {
    type: "select",
    key: "situation",
    label: "Pregnant or breastfeeding?",
    default: "none",
    options: [
      { value: "none", label: "No" },
      { value: "pregnant", label: "Pregnant (+0.3 L)" },
      { value: "breastfeeding", label: "Breastfeeding (+0.7 L)" },
    ],
  },
];

function climateOf(v: Values): Climate {
  const c = str(v, "climate", "temperate");
  return c === "hot" || c === "veryhot" ? c : "temperate";
}

function situationOf(v: Values): Situation {
  const s = str(v, "situation", "none");
  return s === "pregnant" || s === "breastfeeding" ? s : "none";
}

function compute(v: Values): CalcResult {
  const weightKg = readWeightKg(v);
  if (weightKg === null) return { error: "Enter your body weight." };
  const input: WaterInput = {
    weightKg,
    activity: activityIndex(str(v, "activity", "moderate")),
    exerciseMinutes: numOrNull(v, "minutes"),
    climate: climateOf(v),
    situation: situationOf(v),
  };
  const problem = checkWaterInput(input);
  if (problem) return { error: problem };

  const system = systemOf(v);
  const imperial = system === "imperial";
  const r = calculateWater(input);

  // Show amounts in the unit system the person chose: liters and 250 mL glasses, or fluid ounces and 8 oz cups.
  const amount = (ml: number) => (imperial ? mlToFlOz(ml) : mlToLiters(ml));
  const amountText = (ml: number) => (imperial ? `${formatNumber(mlToFlOz(ml), { decimals: 0 })} fl oz` : `${trimNumber(mlToLiters(ml), 2)} L`);
  const glass = imperial ? 8 : 250; // fl oz or mL
  const glasses = imperial ? mlToFlOz(r.totalMl) / glass : r.totalMl / glass;
  const bottles = r.totalMl / 500;
  const level = ACTIVITY_LEVELS[input.activity];

  return {
    outputs: [
      imperial
        ? { label: "Daily water target", value: mlToFlOz(r.totalMl), format: "integer", unit: "fl oz", highlight: true, hint: `About ${trimNumber(mlToLiters(r.totalMl), 2)} liters` }
        : { label: "Daily water target", value: mlToLiters(r.totalMl), format: "number", decimals: 2, unit: "liters", highlight: true, hint: `About ${formatNumber(mlToFlOz(r.totalMl), { decimals: 0 })} fl oz` },
      { label: imperial ? "Cups (8 fl oz each)" : "Glasses (250 mL each)", value: glasses, format: "number", decimals: 1 },
      { label: "Bottles (500 mL / 16.9 fl oz)", value: bottles, format: "number", decimals: 1 },
      { label: "Per waking hour", value: amount(r.perHourMl), format: "number", decimals: imperial ? 1 : 2, unit: imperial ? "fl oz" : "L", hint: "Spread over about 16 waking hours" },
      { label: "Added for exercise", value: amountText(r.exerciseMl), format: "text", hint: `${r.minutes} minutes a day` },
    ],
    charts: [
      {
        type: "donut",
        title: `Where your ${amountText(r.totalMl)} comes from`,
        format: "number",
        data: [
          { label: `Body weight (${imperial ? "fl oz" : "mL"})`, value: Math.round(imperial ? mlToFlOz(r.baseMl) : r.baseMl), color: "#2563eb" },
          { label: "Exercise", value: Math.round(imperial ? mlToFlOz(r.exerciseMl) : r.exerciseMl), color: "#10b981" },
          { label: "Climate", value: Math.round(imperial ? mlToFlOz(r.climateMl) : r.climateMl), color: "#f59e0b" },
          { label: "Pregnancy or breastfeeding", value: Math.round(imperial ? mlToFlOz(r.situationMl) : r.situationMl), color: "#8b5cf6" },
        ],
        centerLabel: "Total",
        centerValue: amountText(r.totalMl),
      },
    ],
    table: {
      title: "A way to spread it through the day",
      columns: ["When", "Share", "Amount"],
      rows: SCHEDULE.map(([when, share]) => [when, `${Math.round(share * 100)}%`, amountText(r.totalMl * share)]),
      align: ["left", "right", "right"],
    },
    steps: [
      `Baseline = ${trimNumber(weightKg, 1)} kg × 33 mL = ${formatNumber(Math.round(r.baseMl))} mL`,
      `Exercise = ${r.minutes} min × 500 mL ÷ 60 = ${formatNumber(Math.round(r.exerciseMl))} mL (${level.label.toLowerCase()})`,
      ...(r.climateMl > 0 ? [`Climate adjustment = ${formatNumber(Math.round(r.climateMl))} mL`] : []),
      ...(r.situationMl > 0 ? [`Pregnancy or breastfeeding allowance = ${r.situationMl} mL`] : []),
      `Total = ${formatNumber(Math.round(r.rawMl))} mL, rounded to ${formatNumber(r.totalMl)} mL (${amountText(r.totalMl)})`,
    ],
    notes: [
      "This target covers water and other drinks such as tea, coffee and milk. Around 20% of the water most people take in comes from food, so you do not need to drink every drop of it.",
      "Your thirst and urine color are the best day-to-day check: pale yellow usually means you are drinking enough. Drink more when it is hot, when you sweat a lot, at altitude, or when you have a fever, vomiting or diarrhea.",
      "Spread your drinking through the day. Drinking very large amounts in a short time can dilute blood sodium, which is rare but dangerous.",
      "If you have kidney, heart or liver disease or take diuretics, your doctor may give you a fluid limit that overrides this estimate.",
      NOT_MEDICAL_NOTE,
    ],
  };
}

export default function WaterIntakeCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="water-intake-calculator"
      formula={
        <>
          <p>
            Daily water = 33 mL × body weight (kg) + 500 mL × hours of exercise, then plus 10% or 20% for hot weather, then plus 300 mL if pregnant or 700 mL if
            breastfeeding. The result is rounded to the nearest 50 mL.
          </p>
          <p>
            33 mL per kg is the middle of the common 30 to 35 mL per kg guideline for healthy adults, and about half a liter per hour of exercise sits in the
            usual 400 to 600 mL range. For comparison, the US National Academies set adequate total water intake, including food, at about 3.7 L a day for men
            and 2.7 L for women.
          </p>
          <p>Typical exercise minutes per day by activity level are 0, 20, 40, 60 and 90. Type your own minutes to override them.</p>
        </>
      }
    />
  );
}
