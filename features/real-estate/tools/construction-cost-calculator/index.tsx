"use client";

import { CalculatorTool, bool, num, str, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatPercent } from "@/lib/format";
import { areaUnitOptions } from "../../_shared/real-estate-p0-1/area";
import { formatQuantity } from "../../_shared/real-estate-p0-1/format";
import { COST_HEADS, ConstructionError, estimateConstruction, type ConstructionEstimate } from "./logic";

const splitFields: FieldDef[] = COST_HEADS.map(
  (h): FieldDef => ({
    type: "number",
    key: `split_${h.id}`,
    label: h.label,
    default: h.defaultPct,
    min: 0,
    max: 100,
    step: 0.5,
    suffix: "%",
    optional: true,
    showIf: (v) => bool(v, "customSplit"),
  }),
);

const fields: FieldDef[] = [
  { type: "heading", key: "h-building", label: "Building" },
  { type: "number", key: "area", label: "Total built-up area (all floors)", default: 1_500, min: 0, width: "full", units: areaUnitOptions(["ft2", "m2", "yd2"]), defaultUnit: "ft2" },
  {
    type: "number",
    key: "rate",
    label: "Construction cost per sq ft",
    default: 2_000,
    min: 0,
    width: "full",
    hint: "Get current rates from local builders. They vary by city, structure and finish. The rate is per sq ft whichever unit you use for the area.",
  },
  { type: "heading", key: "h-other", label: "Other costs" },
  { type: "number", key: "design", label: "Architect and design fee", default: 3, min: 0, max: 30, step: 0.5, suffix: "% of cost", optional: true },
  { type: "number", key: "site", label: "Site and other works", default: 0, min: 0, optional: true, hint: "Boundary wall, borewell, sump, approvals and utility connections." },
  { type: "number", key: "contingency", label: "Contingency", default: 5, min: 0, max: 50, step: 0.5, suffix: "%", optional: true, width: "full", hint: "Costs usually rise during construction. Many builders suggest 5–10%." },
  { type: "heading", key: "h-split", label: "Material breakdown" },
  { type: "toggle", key: "customSplit", label: "Edit the cost split", default: false, width: "full", hint: "The default split is a rule of thumb for a reinforced-concrete house. Change it to match your builder's estimate." },
  ...splitFields,
];

function compute(v: Values & { currency: string }): CalcResult {
  const custom = bool(v, "customSplit");
  const split: Record<string, number> | undefined = custom ? Object.fromEntries(COST_HEADS.map((h) => [h.id, num(v, `split_${h.id}`, 0)])) : undefined;
  const unit = str(v, "areaUnit", "ft2");
  const design = num(v, "design");
  const site = num(v, "site");
  const contingency = num(v, "contingency");
  if (design < 0 || site < 0 || contingency < 0) return { error: "Fees, site works and contingency cannot be negative." };
  if (split && Object.values(split).some((x) => x < 0)) return { error: "Cost split percentages cannot be negative." };

  let r: ConstructionEstimate;
  try {
    r = estimateConstruction({ area: num(v, "area"), unit, ratePerSqft: num(v, "rate"), designFeePct: design, siteWorks: site, contingencyPct: contingency, split });
  } catch (e) {
    if (e instanceof ConstructionError) return { error: e.message };
    throw e;
  }

  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const rate = num(v, "rate");

  const outputs: CalcOutput[] = [
    { label: "Estimated construction budget", value: r.total, format: "currency", decimals: 0, highlight: true, hint: "build cost + design fee + site works + contingency" },
    { label: "Base construction cost", value: r.baseCost, format: "currency", decimals: 0, hint: `${formatQuantity(r.areaSqft)} sq ft × ${cur(rate)}` },
    { label: "All-in cost per sq ft", value: r.allInPerSqft, format: "currency", decimals: 0, hint: "total budget ÷ built-up area" },
    { label: "Materials", value: r.materials, format: "currency", decimals: 0, hint: `${formatPercent((r.materials / r.baseCost) * 100, 0)} of the build cost` },
    { label: "Labour", value: r.labour, format: "currency", decimals: 0, hint: `${formatPercent((r.labour / r.baseCost) * 100, 0)} of the build cost` },
    { label: "Contractor overheads and profit", value: r.overhead, format: "currency", decimals: 0, hint: `${formatPercent((r.overhead / r.baseCost) * 100, 0)} of the build cost` },
  ];
  if (r.designFee > 0) outputs.push({ label: "Architect and design fee", value: r.designFee, format: "currency", decimals: 0 });
  if (r.siteWorks > 0) outputs.push({ label: "Site and other works", value: r.siteWorks, format: "currency", decimals: 0 });
  if (r.contingency > 0) outputs.push({ label: "Contingency", value: r.contingency, format: "currency", decimals: 0 });

  const charts: ChartSpec[] = [
    {
      type: "donut",
      title: "Where the build cost goes",
      format: "currency",
      data: r.heads.map((h) => ({ label: h.label, value: h.amount })),
      centerLabel: "Build cost",
      centerValue: cur(r.baseCost),
    },
    {
      type: "bar",
      title: "Budget components",
      format: "currency",
      data: [
        { label: "Build cost", value: r.baseCost },
        { label: "Design fee", value: r.designFee },
        { label: "Site works", value: r.siteWorks },
        { label: "Contingency", value: r.contingency },
      ],
    },
  ];

  const splitOff = Math.abs(r.splitTotalPct - 100) > 0.01;
  const notes = [
    "The rate per sq ft is the biggest lever. It depends on the city, the structure, the quality of finishes and how the builder prices the job, so compare two or three quotes before fixing the budget.",
    "Not included: the land, interior furnishing, taxes such as GST, loan interest, and any rise in material prices after you set the budget.",
    "The material split is a rule of thumb for a reinforced-concrete house. Use it to see how much of the budget goes to cement, steel, finishing and labour, and edit the shares to match your builder's estimate.",
  ];

  const steps = [
    unit === "ft2" ? `Built-up area = ${formatQuantity(r.areaSqft)} sq ft` : `Built-up area = ${formatQuantity(num(v, "area"))} ${unit} = ${formatQuantity(r.areaSqft)} sq ft`,
    `Base construction cost = area × rate = ${formatQuantity(r.areaSqft)} × ${cur(rate)} = ${cur(r.baseCost)}`,
    `Design fee = ${formatPercent(design, 1)} × ${cur(r.baseCost)} = ${cur(r.designFee)}; site works = ${cur(r.siteWorks)}`,
    `Contingency = ${formatPercent(contingency, 1)} × (${cur(r.baseCost)} + ${cur(r.designFee)} + ${cur(r.siteWorks)}) = ${cur(r.contingency)}`,
    `Total = ${cur(r.baseCost)} + ${cur(r.designFee)} + ${cur(r.siteWorks)} + ${cur(r.contingency)} = ${cur(r.total)}`,
  ];

  return {
    outputs,
    warning: splitOff ? `Your cost split adds up to ${formatPercent(r.splitTotalPct, 1)}, not 100%, so the shares were scaled to total 100% for the breakdown.` : undefined,
    charts,
    table: {
      title: "Material and labour breakdown of the build cost",
      columns: ["Cost head", "Share", "Amount", "Per sq ft"],
      rows: [
        ...r.heads.map((h) => [h.label, formatPercent(h.pct, 1), cur(h.amount), cur(h.perSqft)]),
        ["Total build cost", "100%", cur(r.baseCost), cur(r.baseCost / r.areaSqft)],
      ],
      maxHeight: 420,
    },
    notes,
    steps,
  };
}

export default function ConstructionCostCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="construction-cost-calculator"
      formula={
        <>
          <p>Base construction cost = built-up area in sq ft × construction cost per sq ft</p>
          <p>
            Design fee = fee % × base cost. Contingency = contingency % × (base cost + design fee + site works). Budget = base cost + design fee +
            site works + contingency.
          </p>
          <p>
            The breakdown splits the base cost across cement, steel, other materials, labour and contractor overheads using percentage shares. If the
            shares you enter do not total 100%, each share is divided by their total so the amounts always add up to the base cost.
          </p>
        </>
      }
    />
  );
}
