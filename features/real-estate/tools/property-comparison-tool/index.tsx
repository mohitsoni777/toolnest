"use client";

import { useId } from "react";
import { Alert, Badge, Card, SimpleTable, Slider } from "@/components/ui";
import { TableTool, type CalcOutput, type ChartSpec, type ColumnDef, type Row } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { DEFAULT_WEIGHTS, propertyMetrics, rankProperties, toNumberOrNull, type Ranked, type Weights } from "./logic";

const TYPES = ["Apartment", "Independent house", "Villa", "Plot", "Commercial"];

const columns: ColumnDef[] = [
  { key: "name", label: "Property", type: "text", width: "12rem", placeholder: "e.g. Riverside 2BHK" },
  { key: "location", label: "Location", type: "text", width: "10rem", placeholder: "Area or city" },
  { key: "type", label: "Type", type: "select", options: TYPES, width: "9rem" },
  { key: "price", label: "Price", type: "currency", width: "9rem", decimals: 0 },
  { key: "area", label: "Area (sq ft)", type: "number", width: "6.5rem", decimals: 0 },
  { key: "rent", label: "Monthly rent (if let out)", type: "currency", width: "8rem", decimals: 0 },
  { key: "growth", label: "Price growth (% a year)", type: "percent", width: "7rem", decimals: 1 },
  { key: "locScore", label: "Location score (1–10)", type: "number", width: "6.5rem", decimals: 0 },
  { key: "ppsf", label: "Price per sq ft", type: "computed", computedFormat: "currency", decimals: 0, compute: (r) => propertyMetrics(r).pricePerSqft ?? "—" },
  { key: "yield", label: "Gross yield", type: "computed", computedFormat: "percent", decimals: 2, compute: (r) => propertyMetrics(r).grossYieldPct ?? "—" },
  { key: "ret", label: "Return a year (yield + growth)", type: "computed", computedFormat: "percent", decimals: 2, compute: (r) => propertyMetrics(r).totalReturnPct ?? "—" },
];

/** Example properties with different trade-offs. They are placeholders to be replaced with real listings. */
const INITIAL_ROWS = [
  { name: "Riverside 2BHK flat", location: "Riverside Road", type: "Apartment", price: 8500000, area: 1000, rent: 27000, growth: 6, locScore: 9 },
  { name: "Maple Avenue 3BHK flat", location: "Maple Avenue", type: "Apartment", price: 11000000, area: 1500, rent: 30000, growth: 5, locScore: 7 },
  { name: "Hillcrest house", location: "Hillcrest Colony", type: "Independent house", price: 15000000, area: 2400, rent: 36000, growth: 7, locScore: 5 },
];

const nameOf = (r: Row, index: number): string => (typeof r.name === "string" && r.name.trim() ? r.name.trim() : `Property ${index + 1}`);

function WeightControl({ label, hint, value, onChange }: { label: string; hint: string; value: number; onChange: (n: number) => void }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
        {label}
      </label>
      <Slider id={id} value={value} onChange={onChange} min={0} max={100} step={5} format={(n) => String(n)} />
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
    </div>
  );
}

export default function PropertyComparisonTool() {
  const [stored, setWeights] = useLocalStorageState<Weights>("property-comparison:weights", DEFAULT_WEIGHTS);
  const weights: Weights = { ...DEFAULT_WEIGHTS, ...stored };

  const rankOf = (rows: Row[]): Ranked[] => rankProperties(rows.map((r, i) => ({ id: r.id, name: nameOf(r, i), raw: r })), weights);

  const summary = (rows: Row[], cur: string): CalcOutput[] => {
    const money = (n: number) => formatCurrency(n, cur, { decimals: 0 });
    const info = rows.map((r, i) => ({ name: nameOf(r, i), price: toNumberOrNull(r.price), area: toNumberOrNull(r.area), m: propertyMetrics(r) }));
    const ranked = rankOf(rows);
    const out: CalcOutput[] = [];
    if (ranked.length >= 2) {
      out.push({ label: "Best overall match", value: ranked[0].name, format: "text", highlight: true, hint: `score ${formatNumber(ranked[0].score, { decimals: 0 })} of 100 with your weights` });
    } else {
      out.push({ label: "Properties compared", value: rows.length, format: "integer", highlight: true, hint: "add at least two with a price and area to rank them" });
    }
    const pick = <T,>(items: T[], value: (t: T) => number | null, best: "min" | "max"): { item: T; value: number } | null => {
      let found: { item: T; value: number } | null = null;
      for (const item of items) {
        const v = value(item);
        if (v === null) continue;
        if (found === null || (best === "min" ? v < found.value : v > found.value)) found = { item, value: v };
      }
      return found;
    };
    const cheapest = pick(info, (i) => i.m.pricePerSqft, "min");
    if (cheapest) out.push({ label: "Lowest price per sq ft", value: cheapest.item.name, format: "text", hint: money(cheapest.value) });
    const yielding = pick(info, (i) => i.m.grossYieldPct, "max");
    if (yielding) out.push({ label: "Highest gross yield", value: yielding.item.name, format: "text", hint: formatPercent(yielding.value, 2) });
    const returning = pick(info, (i) => i.m.totalReturnPct, "max");
    if (returning) out.push({ label: "Highest return a year", value: returning.item.name, format: "text", hint: `${formatPercent(returning.value, 2)} yield plus growth` });
    const lowest = pick(info, (i) => (i.price !== null && i.price > 0 ? i.price : null), "min");
    if (lowest) out.push({ label: "Lowest price", value: lowest.item.name, format: "text", hint: money(lowest.value) });
    const largest = pick(info, (i) => (i.area !== null && i.area > 0 ? i.area : null), "max");
    if (largest) out.push({ label: "Largest area", value: largest.item.name, format: "text", hint: `${formatNumber(largest.value, { decimals: 0 })} sq ft` });
    return out;
  };

  const charts = (rows: Row[]): ChartSpec[] => {
    const info = rows.map((r, i) => ({ name: nameOf(r, i), m: propertyMetrics(r) }));
    const specs: ChartSpec[] = [];
    const priced = info.filter((i) => i.m.pricePerSqft !== null);
    if (priced.length >= 2) specs.push({ type: "bar", title: "Price per sq ft", format: "currency", data: priced.map((i) => ({ label: i.name, value: i.m.pricePerSqft ?? 0 })) });
    const returning = info.filter((i) => i.m.totalReturnPct !== null);
    if (returning.length >= 2) specs.push({ type: "bar", title: "Return a year (gross yield + price growth)", format: "percent", data: returning.map((i) => ({ label: i.name, value: i.m.totalReturnPct ?? 0 })) });
    const ranked = rankOf(rows);
    if (ranked.length >= 2) specs.push({ type: "bar", title: "Overall score with your weights (0 to 100)", format: "number", data: ranked.map((r) => ({ label: r.name, value: r.score })) });
    return specs;
  };

  const panel = (rows: Row[], cur: string) => {
    const ranked = rankOf(rows);
    const noWeight = weights.price + weights.returns + weights.location <= 0;
    return (
      <div className="flex flex-col gap-3">
        <Card>
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Rank by what matters to you</p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Set how much each factor counts. A score of 100 means best on every factor you weighted, and 0 means worst, but only among the properties in this list.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <WeightControl label="Price" hint="Lower price per sq ft scores higher." value={weights.price} onChange={(n) => setWeights((w) => ({ ...DEFAULT_WEIGHTS, ...w, price: n }))} />
            <WeightControl label="Returns" hint="Higher gross yield plus price growth scores higher." value={weights.returns} onChange={(n) => setWeights((w) => ({ ...DEFAULT_WEIGHTS, ...w, returns: n }))} />
            <WeightControl label="Location" hint="Your 1 to 10 score. A blank score counts as 5." value={weights.location} onChange={(n) => setWeights((w) => ({ ...DEFAULT_WEIGHTS, ...w, location: n }))} />
          </div>
          <div className="mt-4">
            {noWeight ? (
              <Alert tone="info">Give at least one factor a weight above zero to rank the properties.</Alert>
            ) : ranked.length < 2 ? (
              <Alert tone="info">Enter a price and an area for at least two properties to see a ranking.</Alert>
            ) : (
              <SimpleTable
                headers={["Rank", "Property", "Score", "Price per sq ft", "Gross yield", "Return a year", "Location"]}
                align={["left", "left", "right", "right", "right", "right", "right"]}
                rows={ranked.map((r) => [
                  r.rank === 1 ? <Badge key={r.id} tone="green">1 · best</Badge> : String(r.rank),
                  r.name,
                  formatNumber(r.score, { decimals: 0 }),
                  r.metrics.pricePerSqft === null ? "—" : formatCurrency(r.metrics.pricePerSqft, cur, { decimals: 0 }),
                  r.metrics.grossYieldPct === null ? "—" : formatPercent(r.metrics.grossYieldPct, 2),
                  r.metrics.totalReturnPct === null ? "—" : formatPercent(r.metrics.totalReturnPct, 2),
                  r.metrics.locationScore === null ? "—" : formatNumber(r.metrics.locationScore, { decimals: 0 }),
                ])}
              />
            )}
          </div>
        </Card>
        <Alert tone="info" title="About the example properties">
          The three properties above are examples to show how the comparison works. Replace them with your own listings, add rows for more, and delete the ones you do not need. Areas are in square feet; use the Area Conversion Calculator first if your listings use another unit. Gross yield ignores vacancy and costs, so use the Rental Yield Calculator for a closer look at any property.
        </Alert>
      </div>
    );
  };

  return (
    <TableTool
      columns={columns}
      initialRows={INITIAL_ROWS}
      storageKey="property-comparison-tool"
      currency="INR"
      summary={summary}
      charts={charts}
      renderExtra={panel}
      addLabel="Add property"
      exportName="property-comparison"
      emptyText="No properties yet. Add one to start comparing."
    />
  );
}
