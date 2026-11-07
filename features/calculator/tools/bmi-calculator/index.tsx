"use client";

import { CalculatorTool, numOrNull, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatNumber } from "@/lib/format";
import { cmToFeetInches, heightLabel, kgToPounds, readBody, weightLabel, type BodyLimits, type UnitSystem } from "@/features/calculator/_shared/calculator-p0-1/body";
import { BmiGauge } from "./gauge";
import { SCALES, computeBmi, rangeLabel, type BmiScale } from "./logic";

const isUs = (v: Values) => str(v, "system") === "us";
const isMetric = (v: Values) => !isUs(v);

const LIMITS: BodyLimits = { minHeightCm: 50, maxHeightCm: 275, minWeightKg: 2, maxWeightKg: 650 };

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
  { type: "number", key: "heightCm", label: "Height", default: 175, min: 0, max: 275, step: 0.5, suffix: "cm", showIf: isMetric },
  { type: "number", key: "weightKg", label: "Weight", default: 70, min: 0, step: 0.1, suffix: "kg", showIf: isMetric },
  { type: "number", key: "heightFt", label: "Height: feet", default: 5, min: 0, max: 9, step: 1, suffix: "ft", showIf: isUs },
  { type: "number", key: "heightIn", label: "Height: inches", default: 9, min: 0, max: 11.9, step: 0.5, suffix: "in", optional: true, showIf: isUs },
  { type: "number", key: "weightLb", label: "Weight", default: 154, min: 0, step: 0.5, suffix: "lb", showIf: isUs, width: "full" },
  {
    type: "select",
    key: "scale",
    label: "Category scale",
    default: "who",
    width: "full",
    hint: "The WHO scale is the international standard for adults. The Asia-Pacific scale uses lower limits for overweight and obesity.",
    options: [
      { value: "who", label: "WHO adult classification (international)" },
      { value: "asia", label: "Asia-Pacific classification" },
    ],
  },
  {
    type: "number",
    key: "age",
    label: "Age (optional)",
    default: null,
    min: 2,
    max: 120,
    step: 1,
    suffix: "years",
    optional: true,
    hint: "The categories are for adults. Under 18, BMI is read against growth charts instead.",
  },
];

function compute(v: Values): CalcResult {
  const system: UnitSystem = isUs(v) ? "us" : "metric";
  const scale: BmiScale = str(v, "scale") === "asia" ? "asia" : "who";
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
  const r = computeBmi(m, scale);
  const age = numOrNull(v, "age");
  const child = age !== null && age < 18;
  const unit = system === "us" ? "lb" : "kg";
  const w = (kg: number) => `${formatNumber(system === "us" ? kgToPounds(kg) : kg, { decimals: 1 })} ${unit}`;
  const info = SCALES[scale];

  const outputs: CalcOutput[] = [
    {
      label: "Your BMI",
      value: r.text,
      format: "text",
      unit: "kg/m²",
      highlight: true,
      hint: child ? "adult categories don't apply under 18" : r.band.label,
    },
  ];
  if (!child) {
    outputs.push(
      { label: "Category", value: r.band.label, format: "text", hint: `BMI ${rangeLabel(r.band)} · ${info.name}` },
      {
        label: "Healthy weight for your height",
        value: `${w(r.healthyKg.min)} to ${w(r.healthyKg.max)}`,
        format: "text",
        hint: `BMI ${info.healthy.min} to ${info.healthy.max} at ${heightLabel(m.heightCm, system)}`,
      },
      {
        label: "To reach the healthy range",
        value: r.changeKg === 0 ? "You are within it" : `${r.changeKg < 0 ? "Lose" : "Gain"} about ${w(Math.abs(r.changeKg))}`,
        format: "text",
      },
    );
  }

  const steps: string[] = [];
  if (system === "us") {
    const ft = cmToFeetInches(m.heightCm);
    steps.push(`Convert: ${ft.feet} ft ${ft.inches} in = ${formatNumber(m.heightCm, { decimals: 1 })} cm, and ${weightLabel(m.weightKg, "us")} = ${formatNumber(m.weightKg, { decimals: 2 })} kg.`);
  }
  steps.push(`BMI = weight (kg) ÷ height (m)² = ${formatNumber(m.weightKg, { decimals: 2 })} ÷ (${formatNumber(m.heightCm / 100, { decimals: 3 })})² = ${formatNumber(r.value, { decimals: 2 })}`);

  return {
    outputs,
    warning: child
      ? "BMI categories for adults don't apply under 18. For children and teens, BMI is compared with growth charts by age and sex, so ask a pediatrician or use a percentile chart."
      : undefined,
    extra: child ? undefined : <BmiGauge value={r.value} text={r.text} scale={scale} bandLabel={r.band.label} />,
    table: child
      ? undefined
      : {
          title: `BMI categories at ${heightLabel(m.heightCm, system)}`,
          columns: ["Category", "BMI", `Weight (${unit})`],
          rows: r.bands.map((b) => [
            b.band === r.band ? `${b.band.label}  ◀ you` : b.band.label,
            rangeLabel(b.band),
            b.kind === "below" ? `under ${w(b.highKg ?? 0)}` : b.kind === "above" ? `${w(b.lowKg ?? 0)} or more` : `${w(b.lowKg ?? 0)} to ${w(b.highKg ?? 0)}`,
          ]),
          align: ["left", "left", "right"],
        },
    notes: [
      "BMI is a screening number, not a diagnosis. It doesn't separate muscle from fat, so it can read high for athletes and low for people who have lost muscle, and it is less reliable for older adults and during pregnancy.",
    ],
    steps,
  };
}

export default function BmiCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="calculator-bmi-calculator"
      formula={
        <>
          <p>
            <strong>BMI = weight (kg) ÷ height (m)²</strong>. In pounds and inches the same formula is BMI = 703 × weight (lb) ÷ height (in)²; this calculator converts to kilograms and
            meters first (1 lb = 0.45359237 kg, 1 in = 2.54 cm), so the result is exact.
          </p>
          <p>
            Categories: <strong>{SCALES.who.name}</strong> (WHO, 2000): under 18.5 underweight (thinness grades below 17 and 16), 18.5 to 24.9 normal, 25 to 29.9 overweight, 30 to 34.9 class I
            obesity, 35 to 39.9 class II, 40 or more class III. <strong>{SCALES.asia.name}</strong> (WHO Western Pacific Region, IASO and IOTF, 2000): under 18.5 underweight, 18.5 to 22.9 normal,
            23 to 24.9 overweight (at risk), 25 to 29.9 class I obesity, 30 or more class II.
          </p>
          <p>The healthy weight range is the weight that gives the lowest and highest BMI in the normal band for your height. BMI is shown to one decimal place, or two when rounding would cross a category limit.</p>
        </>
      }
    />
  );
}
