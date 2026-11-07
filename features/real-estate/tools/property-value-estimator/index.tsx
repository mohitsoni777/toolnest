"use client";

import { CalculatorTool, num, str, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatPercent } from "@/lib/format";
import { areaUnitOptions } from "../../_shared/real-estate-p0-1/area";
import { formatQuantity } from "../../_shared/real-estate-p0-1/format";
import { CONDITIONS, LOCATION_FACTORS, MAX_AGE_DEPRECIATION_PCT, ValueError, estimateValue, type ValueEstimate } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-property", label: "Property" },
  { type: "number", key: "area", label: "Area", default: 1_200, min: 0, width: "full", units: areaUnitOptions(["ft2", "m2", "yd2"]), defaultUnit: "ft2" },
  { type: "number", key: "rate", label: "Market rate per sq ft", default: 6_500, min: 0, width: "full", hint: "The going rate for similar properties in the same locality, from recent deals or listings." },
  {
    type: "select",
    key: "location",
    label: "Location factor",
    default: "good",
    width: "full",
    options: LOCATION_FACTORS.map((l) => ({ value: l.value, label: l.label })),
    hint: "How this property's micro-location compares with the area average used for the rate.",
  },
  { type: "number", key: "locationCustom", label: "Custom location adjustment", default: 0, min: -50, max: 100, step: 0.5, suffix: "%", width: "full", showIf: (v) => str(v, "location") === "custom" },
  { type: "heading", key: "h-adjust", label: "Adjustments (optional)" },
  { type: "select", key: "condition", label: "Condition", default: "good", width: "full", options: CONDITIONS.map((c) => ({ value: c.value, label: c.label })) },
  { type: "number", key: "age", label: "Property age", default: 5, min: 0, max: 100, suffix: "years", optional: true },
  { type: "number", key: "dep", label: "Depreciation per year", default: 1, min: 0, max: 5, step: 0.1, suffix: "%", optional: true, hint: `Total age deduction is capped at ${MAX_AGE_DEPRECIATION_PCT}%.` },
  { type: "number", key: "other", label: "Other premium or discount", default: 0, min: -50, max: 50, step: 0.5, suffix: "%", optional: true, hint: "View, floor, corner plot, parking, noise. Use a negative number for a discount." },
  { type: "number", key: "addons", label: "Add-ons (fixed amount)", default: 0, min: 0, optional: true, hint: "Covered parking, furnishing, fittings or solar that are not in the market rate." },
  { type: "heading", key: "h-range", label: "Estimate range" },
  { type: "number", key: "margin", label: "Range either side of the estimate", default: 8, min: 0, max: 50, step: 1, suffix: "%", width: "full", hint: "Valuations are never exact. A wider range suits thin markets or unusual properties." },
];

const SIGN_COLORS = { positive: "#10b981", negative: "#ef4444" } as const;

function compute(v: Values & { currency: string }): CalcResult {
  const location = str(v, "location", "average");
  const locationPct = location === "custom" ? num(v, "locationCustom") : (LOCATION_FACTORS.find((l) => l.value === location)?.pct ?? 0);
  const conditionPct = CONDITIONS.find((c) => c.value === str(v, "condition", "good"))?.pct ?? 0;
  const unit = str(v, "areaUnit", "ft2");

  let r: ValueEstimate;
  try {
    r = estimateValue({
      area: num(v, "area"),
      unit,
      ratePerSqft: num(v, "rate"),
      locationPct,
      conditionPct,
      ageYears: num(v, "age"),
      depreciationPerYearPct: num(v, "dep"),
      otherPct: num(v, "other"),
      addOns: num(v, "addons"),
      marginPct: num(v, "margin"),
    });
  } catch (e) {
    if (e instanceof ValueError) return { error: e.message };
    throw e;
  }

  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const signed = (n: number) => `${n >= 0 ? "+" : "−"}${cur(Math.abs(n))}`;
  const margin = num(v, "margin");

  const outputs: CalcOutput[] = [
    { label: "Estimated property value", value: r.value, format: "currency", decimals: 0, highlight: true, hint: `${formatQuantity(r.areaSqft)} sq ft × ${formatCurrency(num(v, "rate"), v.currency, { decimals: 0 })} market rate, adjusted` },
    { label: "Likely range", value: `${cur(r.low)} – ${cur(r.high)}`, format: "text", hint: `${formatPercent(margin, 0)} either side` },
    { label: "Estimated rate per sq ft", value: r.effectiveRate, format: "currency", decimals: 0, hint: "after adjustments and add-ons" },
    { label: "Base value (area × rate)", value: r.baseValue, format: "currency", decimals: 0 },
    { label: "Net adjustment", value: r.adjustment, format: "currency", decimals: 0, hint: `${r.netPct >= 0 ? "+" : "−"}${formatPercent(Math.abs(r.netPct), 1)} of the base value` },
  ];

  const charts: ChartSpec[] = [
    {
      type: "bar",
      title: "How each factor moves the value",
      format: "currency",
      data: r.steps.map((s) => ({ label: s.label.split(" ")[0], value: s.amount, color: s.amount >= 0 ? SIGN_COLORS.positive : SIGN_COLORS.negative })),
    },
  ];

  const rows: (string | number)[][] = [["Base value (area × rate)", "", cur(r.baseValue)]];
  for (const s of r.steps) {
    const label = s.key === "age" ? `Age (${formatQuantity(num(v, "age"))} years × ${formatQuantity(num(v, "dep"))}%)` : s.label;
    rows.push([label, s.pct === null ? "fixed" : `${s.pct >= 0 ? "+" : "−"}${formatPercent(Math.abs(s.pct), 1)}`, signed(s.amount)]);
  }
  rows.push(["Estimated value", `${r.netPct >= 0 ? "+" : "−"}${formatPercent(Math.abs(r.netPct), 1)}`, cur(r.value)]);

  const ageStep = r.steps.find((s) => s.key === "age");
  const notes = [
    "This is a rule-of-thumb estimate from a market rate and a few adjustments. It is not a professional valuation, and banks, courts and tax authorities rely on registered valuers.",
    "The result is only as good as the market rate you enter. Use recent registered deals or genuine asking prices from the same locality and a similar property type, and avoid averages for a whole city.",
  ];
  if (ageStep && ageStep.pct !== null && Math.abs(ageStep.pct) >= MAX_AGE_DEPRECIATION_PCT) notes.push(`Age depreciation reached the ${MAX_AGE_DEPRECIATION_PCT}% cap, so a further year of age no longer lowers the estimate.`);
  if (r.netPct < -25) notes.push("Your adjustments lower the value by more than a quarter. Double-check them against the market rate you used.");

  const steps = [
    `Base value = area × rate = ${formatQuantity(r.areaSqft)} sq ft × ${formatCurrency(num(v, "rate"), v.currency, { decimals: 0 })} = ${cur(r.baseValue)}`,
    `Adjustments = base value × (location ${formatPercent(locationPct, 1)} + condition ${formatPercent(conditionPct, 1)} + age ${formatPercent(ageStep?.pct ?? 0, 1)} + other ${formatPercent(num(v, "other"), 1)}) + add-ons ${cur(num(v, "addons"))} = ${signed(r.adjustment)}`,
    `Estimated value = ${cur(r.baseValue)} ${r.adjustment >= 0 ? "+" : "−"} ${cur(Math.abs(r.adjustment))} = ${cur(r.value)}`,
    `Range = estimate × (1 ± ${formatPercent(margin, 0)}) = ${cur(r.low)} to ${cur(r.high)}`,
  ];

  return {
    outputs,
    charts,
    table: { title: "How the estimate is built", columns: ["Step", "Adjustment", "Amount"], rows, align: ["left", "right", "right"], maxHeight: 360 },
    notes,
    steps,
  };
}

export default function PropertyValueEstimator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="property-value-estimator"
      formula={
        <>
          <p>Base value = area in sq ft × market rate per sq ft</p>
          <p>
            Estimated value = base value × (1 + location % + condition % − age % + other %) + add-ons. Age % is the property age in years times
            the depreciation per year, capped at {MAX_AGE_DEPRECIATION_PCT}%. The percentage presets for location and condition are rules of
            thumb that you can replace with a custom location adjustment and the other premium or discount field.
          </p>
          <p>The range is the estimate plus and minus the percentage you choose.</p>
        </>
      }
    />
  );
}
