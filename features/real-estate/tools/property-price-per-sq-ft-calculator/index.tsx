"use client";

import { CalculatorTool, num, numOrNull, str, type CalcOutput, type CalcResult, type ChartSpec, type FieldDef, type Values } from "@/components/tool-kit";
import { formatCurrency, formatPercent } from "@/lib/format";
import { areaUnitOptions, convertArea, getAreaUnit } from "../../_shared/real-estate-p0-1/area";
import { formatQuantity } from "../../_shared/real-estate-p0-1/format";
import { PRICE_UNIT_IDS, PriceSqftError, pricePerSqft, type PriceSqftResult } from "./logic";

const fields: FieldDef[] = [
  { type: "heading", key: "h-property", label: "Property" },
  { type: "number", key: "price", label: "Total price", default: 8_500_000, min: 0, width: "full" },
  { type: "number", key: "area", label: "Area", default: 1_200, min: 0, width: "full", units: areaUnitOptions(PRICE_UNIT_IDS), defaultUnit: "ft2", hint: "Super built-up, built-up, carpet or plot area, as quoted in the offer." },
  { type: "number", key: "carpet", label: "Carpet area (optional)", default: null, min: 0, optional: true, width: "full", placeholder: "Same unit as above", hint: "Enter it to see the price per carpet area, the space you actually use." },
  { type: "heading", key: "h-extra", label: "Extras and market (optional)" },
  { type: "number", key: "extras", label: "Charges not in the price", default: 0, min: 0, optional: true, width: "full", hint: "Parking, club membership, deposits, GST, stamp duty or registration payable on top." },
  { type: "number", key: "market", label: "Local market rate per sq ft", default: null, min: 0, optional: true, width: "full", placeholder: "e.g. 6500", hint: "A typical rate for similar properties nearby, to see whether the price is high or low." },
];

function compute(v: Values & { currency: string }): CalcResult {
  const unit = str(v, "areaUnit", "ft2");
  const area = num(v, "area");
  const price = num(v, "price");
  let r: PriceSqftResult;
  try {
    r = pricePerSqft({
      price,
      area,
      unit,
      carpetArea: numOrNull(v, "carpet"),
      extras: num(v, "extras"),
      marketRate: numOrNull(v, "market"),
    });
  } catch (e) {
    if (e instanceof PriceSqftError) return { error: e.message };
    throw e;
  }

  const cur = (n: number) => formatCurrency(n, v.currency, { decimals: 0 });
  const unitInfo = getAreaUnit(unit);
  const outputs: CalcOutput[] = [
    { label: "Price per sq ft", value: r.perSqft, format: "currency", highlight: true, hint: `${cur(price)} ÷ ${formatQuantity(r.areaSqft)} sq ft` },
    { label: "Price per sq m", value: r.perSqm, format: "currency" },
    { label: "Price per sq yd (gaj)", value: r.perSqyd, format: "currency" },
  ];
  if (r.perCarpetSqft !== null && r.carpetSqft !== null && r.carpetSharePct !== null) {
    outputs.push({ label: "Price per carpet sq ft", value: r.perCarpetSqft, format: "currency", hint: `carpet area ${formatQuantity(r.carpetSqft)} sq ft, ${formatPercent(r.carpetSharePct, 0)} of the area quoted` });
  }
  if (r.allInPerSqft !== null) outputs.push({ label: "All-in price per sq ft", value: r.allInPerSqft, format: "currency", hint: "price + extra charges, ÷ area" });
  if (r.marketDiffPct !== null && r.priceAtMarket !== null && r.marketDiff !== null) {
    outputs.push(
      { label: r.marketDiffPct >= 0 ? "Above the market rate" : "Below the market rate", value: Math.abs(r.marketDiffPct), format: "percent", decimals: 1, hint: `${cur(Math.abs(r.marketDiff))} ${r.marketDiff >= 0 ? "more" : "less"} than at the market rate` },
      { label: "Price at the market rate", value: r.priceAtMarket, format: "currency", hint: "market rate × area" },
    );
  }

  const bars: { label: string; value: number }[] = [{ label: "This property", value: r.perSqft }];
  if (r.allInPerSqft !== null) bars.push({ label: "All-in", value: r.allInPerSqft });
  if (r.perCarpetSqft !== null) bars.push({ label: "Carpet area", value: r.perCarpetSqft });
  const marketRate = numOrNull(v, "market");
  if (marketRate !== null && marketRate > 0) bars.push({ label: "Market rate", value: marketRate });
  const charts: ChartSpec[] = bars.length > 1 ? [{ type: "bar", title: "Price per sq ft", format: "currency", data: bars }] : [];

  const notes = [
    "Check which area the price is quoted on. Builders often quote super built-up area, which includes your share of lobbies, stairs and amenities. The carpet area is the space inside your walls, so the price per carpet sq ft is always higher.",
  ];
  if (r.marketDiffPct !== null && r.marketDiff !== null) {
    notes.push(`At ${formatPercent(Math.abs(r.marketDiffPct), 1)} ${r.marketDiffPct >= 0 ? "above" : "below"} the market rate you entered, the total price is ${cur(Math.abs(r.marketDiff))} ${r.marketDiff >= 0 ? "higher" : "lower"} than the same area would cost at that rate. Location, floor, age and amenities explain part of any gap.`);
  }
  if (r.carpetSqft !== null && r.carpetSqft > r.areaSqft) notes.push("The carpet area you entered is larger than the area quoted, which is unusual. Check both figures.");

  const factor = convertArea(1, unit, "ft2", null) ?? 1;
  const steps = [
    unit === "ft2" ? `Area = ${formatQuantity(area)} sq ft` : `Area in sq ft = ${formatQuantity(area)} ${unitInfo?.symbol ?? ""} × ${formatQuantity(factor)} = ${formatQuantity(r.areaSqft)} sq ft`,
    `Price per sq ft = total price ÷ area = ${cur(price)} ÷ ${formatQuantity(r.areaSqft)} = ${formatCurrency(r.perSqft, v.currency, { decimals: 2 })}`,
  ];

  return {
    outputs,
    charts,
    table: {
      title: "Price per unit of area",
      columns: ["Unit", "Your area in this unit", "Price per unit"],
      rows: r.perUnit.map((u) => [`${u.label} (${u.symbol})`, formatQuantity(u.area), formatCurrency(u.pricePerUnit, v.currency, { decimals: u.pricePerUnit >= 100 ? 0 : 2 })]),
      maxHeight: 380,
    },
    notes,
    steps,
  };
}

export default function PropertyPricePerSqFtCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      currency="INR"
      storageKey="property-price-per-sq-ft-calculator"
      formula={
        <>
          <p>Price per sq ft = total price ÷ area in sq ft</p>
          <p>
            If you enter the area in another unit, it is first converted to square feet (1 sq m = 10.7639 sq ft, 1 sq yd = 9 sq ft, 1 acre =
            43,560 sq ft). The price per carpet sq ft divides the same price by your carpet area, and the all-in price adds the extra charges
            before dividing. Against a market rate, the difference is (your rate − market rate) ÷ market rate.
          </p>
        </>
      }
    />
  );
}
