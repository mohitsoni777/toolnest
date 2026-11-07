"use client";

import { CalculatorTool, numOrNull, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { NOT_MEDICAL_NOTE } from "../../_shared/health-p0-1/copy";
import { ageField, heightFields, readHeightCm, readWeightKg, systemOf, unitSystemField, weightFields } from "../../_shared/health-p0-1/fields";
import { fixedNumber, heightText, kgIn, trimNumber, weightText, weightUnit } from "../../_shared/health-p0-1/units";
import { BmiGauge } from "./bmi-gauge";
import { calculateBmi, checkBmiInput, type BandRow } from "./logic";

const fields: FieldDef[] = [
  unitSystemField,
  ...heightFields(),
  ...weightFields("weight", {
    label: "Weight",
    metric: { default: 70, min: 2, max: 650, step: 0.5 },
    imperial: { default: 154, min: 4, max: 1433, step: 1 },
  }),
  ageField({ label: "Age (optional)", default: null, optional: true, min: 2, max: 120, hint: "Adult categories apply from age 18." }),
  {
    type: "segmented",
    key: "scheme",
    label: "Category cut-offs",
    default: "who",
    width: "full",
    options: [
      { value: "who", label: "International (WHO)" },
      { value: "asia", label: "Asia-Pacific (WHO)" },
    ],
  },
];

function compute(v: Values): CalcResult {
  const heightCm = readHeightCm(v);
  const weightKg = readWeightKg(v);
  if (heightCm === null || weightKg === null) return { error: "Enter a height and a weight greater than zero." };
  const problem = checkBmiInput({ weightKg, heightCm });
  if (problem) return { error: problem };

  const system = systemOf(v);
  const scheme = str(v, "scheme", "who") === "asia" ? "asia" : "who";
  const r = calculateBmi({ weightKg, heightCm, scheme, ageYears: numOrNull(v, "age") });
  const unit = weightUnit(system);
  const w = (kg: number) => fixedNumber(kgIn(kg, system), 1);
  const normal = r.rows.find((x) => x.band.id === "normal") as BandRow;
  const m = heightCm / 100;

  const toRange =
    r.distance.direction === "none"
      ? "You are in the range"
      : `${r.distance.direction === "lose" ? "Lose" : "Gain"} ${w(r.distance.kg)} ${unit}`;

  const weightRange = (row: BandRow, i: number): string => {
    if (i === 0) return `below ${w(r.rows[1].minKg ?? 0)} ${unit}`;
    if (row.maxKg === null) return `${w(row.minKg ?? 0)} ${unit} and above`;
    return `${w(row.minKg ?? 0)}–${w(row.maxKg)} ${unit}`;
  };

  return {
    warning: r.isMinor
      ? "You entered an age under 18. Adult BMI categories do not apply to children and teens, whose BMI is compared with age- and sex-specific growth charts (CDC or WHO percentiles). A pediatrician can interpret it."
      : undefined,
    outputs: [
      { label: "Your BMI", value: r.bmi, format: "number", decimals: 1, unit: "kg/m²", highlight: true, hint: `${r.band.label} · BMI ${r.band.range}` },
      { label: "BMI category", value: r.band.label, format: "text", hint: scheme === "asia" ? "Asia-Pacific cut-offs" : "WHO adult cut-offs" },
      { label: "Healthy weight range", value: `${w(r.healthy.minKg)}–${w(r.healthy.maxKg)} ${unit}`, format: "text", hint: `BMI ${normal.band.range} at your height` },
      { label: "To reach the healthy range", value: toRange, format: "text" },
      { label: "BMI Prime", value: r.prime, format: "number", decimals: 2, hint: "BMI ÷ 25. Below 1.0 means a BMI under 25." },
    ],
    extra: <BmiGauge value={r.bmi} scheme={scheme} label={r.band.label} />,
    table: {
      title: "BMI categories at your height",
      columns: ["Category", "BMI", `Weight (${unit})`],
      rows: r.rows.map((row, i) => [row.current ? `${row.band.label} (you)` : row.band.label, row.band.range, weightRange(row, i)]),
      align: ["left", "right", "right"],
    },
    steps:
      system === "imperial"
        ? [
            `Height: ${heightText(heightCm, system)} = ${trimNumber(heightCm, 1)} cm = ${trimNumber(m, 3)} m`,
            `Weight: ${weightText(weightKg, system)} = ${trimNumber(weightKg, 1)} kg`,
            `BMI = ${trimNumber(weightKg, 1)} ÷ (${trimNumber(m, 3)})² = ${trimNumber(weightKg, 1)} ÷ ${trimNumber(m * m, 3)} = ${r.bmi.toFixed(1)}`,
          ]
        : [
            `Height: ${trimNumber(heightCm, 1)} cm = ${trimNumber(m, 3)} m`,
            `BMI = ${trimNumber(weightKg, 1)} ÷ (${trimNumber(m, 3)})² = ${trimNumber(weightKg, 1)} ÷ ${trimNumber(m * m, 3)} = ${r.bmi.toFixed(1)}`,
          ],
    notes: [
      "BMI is a screening number, not a diagnosis. It cannot tell muscle from fat or show where fat is stored, so muscular people can read as overweight and older adults who have lost muscle can read as normal.",
      scheme === "asia"
        ? "The Asia-Pacific cut-offs flag health risk from a BMI of 23 and obesity from 25, because risk rises at lower BMI values in many Asian populations."
        : "Some health bodies use lower cut-offs (23 for overweight, 25 for obesity) for people of Asian descent. Switch to Asia-Pacific above to compare.",
      NOT_MEDICAL_NOTE,
    ],
  };
}

export default function BmiCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="bmi-calculator"
      formula={
        <>
          <p>
            BMI = weight (kg) ÷ height (m)². With pounds and inches the same formula reads 703 × weight (lb) ÷ height (in)².
          </p>
          <p>
            WHO adult categories: underweight below 18.5, normal weight 18.5–24.9, overweight 25–29.9, obesity class I 30–34.9, class II 35–39.9 and
            class III 40 or more. The Asia-Pacific option uses 23 for overweight and 25 for obesity.
          </p>
          <p>
            The healthy weight range applies the normal band to your height: 18.5 × height² up to 24.9 × height² (22.9 for Asia-Pacific). BMI Prime is
            your BMI divided by 25.
          </p>
        </>
      }
    />
  );
}
