"use client";

import { Alert, Card, Progress } from "@/components/ui";
import {
  FieldsForm,
  TableTool,
  defaultValues,
  num,
  numOrNull,
  str,
  type CalcOutput,
  type ChartSpec,
  type ColumnDef,
  type FieldDef,
  type Row,
  type Values,
} from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { formatCurrency, formatPercent } from "@/lib/format";
import { convertArea } from "../../_shared/real-estate-p0-1/area";
import { labourCost, lineTotal, materialCost, renovationTotals, type RenovationSettings } from "./logic";

const CATEGORIES = ["Painting", "Flooring", "Kitchen", "Bathroom", "Electrical", "Plumbing", "Carpentry", "Ceiling", "Doors and windows", "Waterproofing", "Demolition and cleanup", "Other"];
const UNITS = ["sq ft", "sq m", "running ft", "piece", "lump sum"];

const columns: ColumnDef[] = [
  { key: "item", label: "Work item", type: "text", width: "13rem", placeholder: "e.g. Living room flooring" },
  { key: "category", label: "Category", type: "select", options: CATEGORIES, width: "10rem" },
  { key: "qty", label: "Quantity", type: "number", width: "6rem", default: 1, decimals: 2, placeholder: "1" },
  { key: "unit", label: "Unit", type: "select", options: UNITS, width: "7rem" },
  { key: "materialRate", label: "Material rate per unit", type: "currency", width: "8rem", decimals: 2 },
  { key: "labourRate", label: "Labour rate per unit", type: "currency", width: "8rem", decimals: 2 },
  { key: "material", label: "Material cost", type: "computed", computedFormat: "currency", decimals: 0, compute: (r) => materialCost(r), sum: true },
  { key: "labour", label: "Labour cost", type: "computed", computedFormat: "currency", decimals: 0, compute: (r) => labourCost(r), sum: true },
  { key: "total", label: "Line total", type: "computed", computedFormat: "currency", decimals: 0, compute: (r) => lineTotal(r), sum: true },
];

/** Starter rows for a 1,000 sq ft flat. The rates are examples in rupees to be replaced with real quotes. */
const INITIAL_ROWS = [
  { item: "Interior painting with putty", category: "Painting", qty: 1000, unit: "sq ft", materialRate: 18, labourRate: 17 },
  { item: "Vitrified tile flooring", category: "Flooring", qty: 1000, unit: "sq ft", materialRate: 85, labourRate: 35 },
  { item: "Modular kitchen with countertop", category: "Kitchen", qty: 1, unit: "lump sum", materialRate: 110000, labourRate: 30000 },
  { item: "Bathroom remodel", category: "Bathroom", qty: 2, unit: "piece", materialRate: 45000, labourRate: 25000 },
  { item: "Rewiring and electrical fittings", category: "Electrical", qty: 1000, unit: "sq ft", materialRate: 40, labourRate: 20 },
  { item: "Plumbing upgrades", category: "Plumbing", qty: 1, unit: "lump sum", materialRate: 25000, labourRate: 15000 },
  { item: "False ceiling in living and bedrooms", category: "Ceiling", qty: 400, unit: "sq ft", materialRate: 55, labourRate: 30 },
  { item: "Wardrobes and woodwork", category: "Carpentry", qty: 100, unit: "sq ft", materialRate: 700, labourRate: 300 },
  { item: "Waterproofing for bathrooms and terrace", category: "Waterproofing", qty: 1, unit: "lump sum", materialRate: 18000, labourRate: 12000 },
  { item: "Debris removal and final cleaning", category: "Demolition and cleanup", qty: 1, unit: "lump sum", materialRate: 0, labourRate: 15000 },
];

const settingFields: FieldDef[] = [
  {
    type: "number",
    key: "area",
    label: "Area being renovated",
    default: 1_000,
    min: 0,
    optional: true,
    units: [
      { value: "ft2", label: "sq ft" },
      { value: "m2", label: "sq m" },
    ],
    hint: "Used for the cost per sq ft.",
  },
  { type: "number", key: "budget", label: "Your budget (optional)", default: null, min: 0, optional: true, hint: "Shows how much is left or over." },
  { type: "number", key: "contractor", label: "Contractor fee or supervision", default: 0, min: 0, max: 100, step: 0.5, suffix: "% of work", optional: true, hint: "Only if your rates do not already include the contractor's margin." },
  { type: "number", key: "contingency", label: "Contingency", default: 10, min: 0, max: 100, step: 1, suffix: "% of work", optional: true, hint: "A cushion for surprises behind walls and floors. Many planners keep 10–20%." },
  { type: "number", key: "tax", label: "Tax on the work (GST or VAT)", default: 0, min: 0, max: 100, step: 0.5, suffix: "%", optional: true, width: "full", hint: "Enter your local rate if it applies to your quotes." },
];

const DEFAULTS = defaultValues(settingFields);

function toSettings(v: Values): RenovationSettings {
  const area = numOrNull(v, "area");
  const unit = str(v, "areaUnit", "ft2");
  return {
    areaSqft: area !== null && area > 0 ? convertArea(area, unit, "ft2", null) : null,
    contractorPct: num(v, "contractor"),
    contingencyPct: num(v, "contingency"),
    taxPct: num(v, "tax"),
    budget: numOrNull(v, "budget"),
  };
}

export default function HomeRenovationBudgetCalculator() {
  const [stored, setStored] = useLocalStorageState<Values>("renovation-budget:settings", DEFAULTS);
  const values = { ...DEFAULTS, ...stored };
  const settings = toSettings(values);

  const summary = (rows: Row[], cur: string): CalcOutput[] => {
    const t = renovationTotals(rows, settings);
    const out: CalcOutput[] = [
      { label: "Estimated total", value: t.grandTotal, format: "currency", decimals: 0, highlight: true, hint: "work + fees + contingency + tax" },
      { label: "Materials", value: t.material, format: "currency", decimals: 0, hint: t.work > 0 ? `${formatPercent((t.material / t.work) * 100, 0)} of the work` : undefined },
      { label: "Labour", value: t.labour, format: "currency", decimals: 0, hint: t.work > 0 ? `${formatPercent((t.labour / t.work) * 100, 0)} of the work` : undefined },
      { label: "Contingency, fees and tax", value: t.contractorFee + t.contingency + t.tax, format: "currency", decimals: 0, hint: `contingency ${formatCurrency(t.contingency, cur, { decimals: 0 })}` },
    ];
    if (t.perSqft !== null) out.push({ label: "Cost per sq ft", value: t.perSqft, format: "currency", decimals: 0 });
    if (t.budgetLeft !== null) out.push({ label: t.budgetLeft >= 0 ? "Left in your budget" : "Over your budget", value: Math.abs(t.budgetLeft), format: "currency", decimals: 0 });
    return out;
  };

  const charts = (rows: Row[]): ChartSpec[] => {
    const t = renovationTotals(rows, settings);
    if (t.grandTotal <= 0) return [];
    const extras = t.contractorFee + t.contingency + t.tax;
    return [
      {
        type: "donut",
        title: "Budget by category",
        format: "currency",
        data: [...t.byCategory.map((c) => ({ label: c.category, value: c.total })), { label: "Contingency, fees and tax", value: extras }],
      },
      {
        type: "donut",
        title: "Materials vs labour",
        format: "currency",
        data: [
          { label: "Materials", value: t.material },
          { label: "Labour", value: t.labour },
          { label: "Contractor fee", value: t.contractorFee },
          { label: "Contingency", value: t.contingency },
          { label: "Tax", value: t.tax },
        ],
      },
    ];
  };

  const extra = (rows: Row[], cur: string) => {
    const t = renovationTotals(rows, settings);
    const money = (n: number) => formatCurrency(n, cur, { decimals: 0 });
    return (
      <div className="flex flex-col gap-3">
        {t.budgetUsedPct !== null && t.budgetLeft !== null && (
          <Card>
            <Progress value={t.budgetUsedPct} label={`Budget used: ${money(t.grandTotal)} of ${money(t.grandTotal + t.budgetLeft)}`} />
            {t.budgetLeft < 0 && (
              <Alert tone="warning" className="mt-3">
                The estimate is {money(Math.abs(t.budgetLeft))} over your budget. Cut scope, choose cheaper materials or phase the work.
              </Alert>
            )}
          </Card>
        )}
        <Alert tone="info" title="About the starter rates">
          The items and rates above are examples for a 1,000 sq ft flat, in rupees. Material and labour rates differ a lot by city and by finish, so replace them with quotes from your contractors, or edit, add and delete rows to match your plan. Each row is quantity × material rate plus quantity × labour rate. Fees, contingency and tax are applied to the total of all rows.
        </Alert>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <p className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">Project settings</p>
        <FieldsForm fields={settingFields} values={values} onChange={(k, val) => setStored((p) => ({ ...DEFAULTS, ...p, [k]: val }))} />
      </Card>
      <TableTool
        columns={columns}
        initialRows={INITIAL_ROWS}
        storageKey="home-renovation-budget-calculator"
        currency="INR"
        summary={summary}
        charts={charts}
        renderExtra={extra}
        addLabel="Add work item"
        exportName="renovation-budget"
        emptyText="No work items yet. Add one, or import a CSV of your contractor's quote."
      />
    </div>
  );
}
