"use client";

import { CalculatorTool, numOrNull, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency } from "@/lib/format";
import { areaFields, cropSelectField, readArea, selectedCrop } from "../../_shared/agriculture-p0-1/fields";
import { fmt, fmtSmart } from "../../_shared/agriculture-p0-1/format";
import { YIELD_UNITS, bagsNeeded, harvest, isLocalYieldUnit, plausibility, scenarios, yieldToKgPerHa } from "./logic";

const fields: FieldDef[] = [
  ...areaFields({
    label: "Cultivated area",
    default: 2,
    defaultUnit: "acre",
    alsoRegion: (v) => isLocalYieldUnit(String(v.yieldValueUnit ?? "")),
  }),
  cropSelectField({ default: "wheat", hint: "Its typical yield is used when you leave your own yield blank.", width: "full" }),
  {
    type: "number",
    key: "yieldValue",
    label: "Your expected yield",
    default: null,
    min: 0,
    optional: true,
    placeholder: "typical for the crop",
    units: YIELD_UNITS.map((u) => ({ value: u.id, label: u.label })),
    defaultUnit: "q/ha",
    hint: "Optional. Type your own figure in the unit shown, or leave it blank to use the crop's typical yield.",
    width: "full",
  },
  { type: "heading", key: "adjustHead", label: "Adjustments (optional)" },
  {
    type: "number",
    key: "loss",
    label: "Harvest and post-harvest loss",
    default: 5,
    min: 0,
    max: 60,
    suffix: "%",
    optional: true,
    hint: "Field, threshing, transport and storage losses are often 5 to 10% for grain.",
  },
  { type: "number", key: "bag", label: "Bag or sack size", default: 50, min: 1, suffix: "kg", optional: true },
  {
    type: "number",
    key: "moistureNow",
    label: "Moisture when weighed",
    default: null,
    min: 0,
    max: 60,
    suffix: "%",
    optional: true,
    hint: "Fill both moisture fields to convert to the weight at the moisture you sell or store at.",
  },
  {
    type: "number",
    key: "moistureStd",
    label: "Moisture for sale or storage",
    default: null,
    min: 0,
    max: 60,
    suffix: "%",
    optional: true,
    hint: "For example 12 to 14% for grain.",
  },
  {
    type: "number",
    key: "price",
    label: "Expected price per quintal (100 kg)",
    default: null,
    min: 0,
    optional: true,
    hint: "Optional. Shows the gross value of the harvest in the currency selected above.",
    width: "full",
  },
];

function compute(v: Values & { currency: string }): CalcResult {
  const area = readArea(v, "area", "cultivated area");
  if (!area.ok) return { error: area.error };
  const crop = selectedCrop(v);
  const userYield = numOrNull(v, "yieldValue");
  const unitId = str(v, "yieldValueUnit", "q/ha");
  const lossPct = numOrNull(v, "loss") ?? 0;
  const moistureNow = numOrNull(v, "moistureNow");
  const moistureStd = numOrNull(v, "moistureStd");
  if ((moistureNow === null) !== (moistureStd === null)) return { error: "Enter both moisture values, or leave both blank." };
  const price = numOrNull(v, "price");
  const bag = numOrNull(v, "bag");

  let yieldKgHa: number;
  let source: string;
  if (userYield !== null) {
    if (!(userYield > 0)) return { error: "Yield must be greater than zero, or leave it blank to use the crop's typical yield." };
    yieldKgHa = yieldToKgPerHa(userYield, unitId, area.ctx);
    source = "your expected yield";
  } else if (crop) {
    yieldKgHa = crop.yieldQ[1] * 100;
    source = `the typical ${crop.name.toLowerCase()} yield`;
  } else {
    return { error: "Enter your expected yield, or choose a crop to use its typical yield." };
  }

  const run = (kgPerHa: number) => harvest({ areaHa: area.ha, yieldKgHa: kgPerHa, lossPct, moistureNow, moistureStd });
  const main = run(yieldKgHa);
  const netQ = main.netKg / 100;
  const money = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const product = crop ? ` · ${crop.yieldProduct}` : "";

  const outputs: CalcOutput[] = [
    {
      label: `Expected harvest${product}`,
      value: fmtSmart(netQ),
      unit: "quintal",
      format: "text",
      highlight: true,
      hint: `${fmt(main.netKg, 0)} kg, or ${fmt(main.netKg / 1000, 2)} tonnes${lossPct > 0 ? " after losses" : ""}`,
    },
    { label: "Net yield per hectare", value: fmtSmart(netQ / area.ha), unit: "q/ha", format: "text" },
    { label: "Net yield per acre", value: fmtSmart(netQ / area.acres), unit: "q/acre", format: "text" },
  ];
  if (lossPct > 0) outputs.push({ label: "Lost before sale", value: fmtSmart(main.lossKg / 100), unit: "quintal", format: "text", hint: `${fmt(lossPct, 1)}% of the harvest` });
  if (bag !== null && bag > 0) outputs.push({ label: "Bags needed", value: fmt(bagsNeeded(main.netKg, bag), 0), unit: `× ${fmt(bag, 0)} kg`, format: "text" });
  if (price !== null && price > 0) outputs.push({ label: "Gross value of the harvest", value: money(netQ * price), format: "text", hint: `at ${money(price)} per quintal` });

  const rows: (string | number)[][] = [];
  const bars: { label: string; value: number }[] = [];
  const addRow = (label: string, kgPerHa: number) => {
    const q = run(kgPerHa).netKg / 100;
    rows.push([label, fmtSmart(kgPerHa / 100), fmtSmart((kgPerHa / 100) * (area.ha / area.acres)), fmtSmart(q), price !== null && price > 0 ? money(q * price) : "—"]);
    bars.push({ label, value: q });
  };
  if (crop) for (const s of scenarios(crop)) addRow(s.label, s.qPerHa * 100);
  if (userYield !== null) addRow("Your yield", yieldKgHa);

  const notes: string[] = [`Calculated from ${source}.`];
  if (crop && userYield !== null) {
    const qHa = yieldKgHa / 100;
    const level = plausibility(qHa, crop);
    if (level === "very-high") {
      notes.push(`${fmtSmart(qHa)} q/ha is far above what ${crop.name.toLowerCase()} normally gives (up to about ${crop.yieldQ[2]} q/ha with good management). Check the unit and the number.`);
    } else if (level === "very-low") {
      notes.push(`${fmtSmart(qHa)} q/ha is far below the usual range for ${crop.name.toLowerCase()} (about ${crop.yieldQ[0]} to ${crop.yieldQ[2]} q/ha). Check the unit and the number.`);
    }
  }
  if (crop) {
    notes.push(
      `Typical yields for ${crop.name.toLowerCase()} are for ${crop.yieldProduct}: about ${crop.yieldQ[0]} q/ha at low input, ${crop.yieldQ[1]} q/ha as a usual average and up to ${crop.yieldQ[2]} q/ha with good management. Your variety, soil, water and season decide where you land.`,
    );
  }
  if (main.moistureFactor !== 1) {
    notes.push(`Weight was adjusted from ${fmt(moistureNow ?? 0, 1)}% to ${fmt(moistureStd ?? 0, 1)}% moisture (factor ${fmt(main.moistureFactor, 4)}).`);
  }

  const steps = [
    `Area = ${fmt(area.ha, 3)} ha (${fmt(area.acres, 3)} acre)`,
    `Yield = ${fmt(yieldKgHa, 1)} kg/ha from ${source}`,
    `Harvest = ${fmt(area.ha, 3)} ha × ${fmt(yieldKgHa, 1)} kg/ha = ${fmt(main.grossKg, 0)} kg`,
  ];
  if (main.moistureFactor !== 1) {
    steps.push(`Moisture adjustment: × (100 − ${fmt(moistureNow ?? 0, 1)}) ÷ (100 − ${fmt(moistureStd ?? 0, 1)}) = ${fmt(main.adjustedKg, 0)} kg`);
  }
  if (lossPct > 0) steps.push(`Loss of ${fmt(lossPct, 1)}% = ${fmt(main.lossKg, 0)} kg, leaving ${fmt(main.netKg, 0)} kg`);

  return {
    outputs,
    charts: bars.length > 1 ? [{ type: "bar", title: "Net harvest by scenario (quintal)", format: "number", data: bars }] : undefined,
    table: rows.length
      ? {
          title: "Scenarios",
          columns: ["Scenario", "Yield (q/ha)", "Yield (q/acre)", "Net harvest (q)", "Value"],
          rows,
        }
      : undefined,
    notes,
    steps,
  };
}

export default function CropYieldCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="crop-yield-calculator"
      resultsTitle="Expected harvest"
      formula={
        <>
          <p>Total harvest = area × yield per unit area. The area is converted to hectares (1 acre = 0.4047 ha) and the yield to kg per hectare first.</p>
          <p>
            If both moisture values are given, the weight is converted to the standard moisture: weight × (100 − moisture when weighed) ÷ (100 − standard
            moisture). Net harvest = adjusted harvest × (1 − loss%). Bags = net kilograms ÷ bag size, rounded up.
          </p>
        </>
      }
    />
  );
}
