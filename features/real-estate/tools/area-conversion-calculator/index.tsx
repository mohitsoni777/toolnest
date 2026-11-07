"use client";

import { CalculatorTool, num, numOrNull, str, type CalcOutput, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { BIGHA_PRESETS, DEFAULT_BIGHA_SQFT, areaUnitOptions, bighaSqft } from "../../_shared/real-estate-p0-1/area";
import { formatQuantity } from "../../_shared/real-estate-p0-1/format";
import { AreaConversionError, convertAreaTable, type AreaConversion } from "./logic";

const fields: FieldDef[] = [
  { type: "number", key: "value", label: "Area", default: 1_000, min: 0, width: "full", units: areaUnitOptions(), defaultUnit: "ft2" },
  { type: "select", key: "to", label: "Convert to", default: "m2", options: areaUnitOptions(), width: "full" },
  {
    type: "select",
    key: "bighaPreset",
    label: "Bigha size (used when bigha is selected)",
    default: "pucca",
    width: "full",
    options: BIGHA_PRESETS.map((p) => ({ value: p.value, label: p.label })),
    hint: "A bigha is not a fixed unit. Its size differs by state and district, so choose the nearest size or enter the exact one from your land records.",
  },
  { type: "number", key: "bighaSqft", label: "Square feet in one bigha", default: DEFAULT_BIGHA_SQFT, min: 0, width: "full", showIf: (v) => str(v, "bighaPreset") === "custom" },
];

function compute(v: Values & { currency: string }): CalcResult {
  const from = str(v, "valueUnit", "ft2");
  const to = str(v, "to", "m2");
  const bighaSize = bighaSqft(str(v, "bighaPreset", "pucca"), numOrNull(v, "bighaSqft"));
  if (bighaSize === null) return { error: "Enter the number of square feet in one bigha." };

  let r: AreaConversion;
  try {
    r = convertAreaTable(num(v, "value"), from, to, bighaSize);
  } catch (e) {
    if (e instanceof AreaConversionError) return { error: e.message };
    throw e;
  }

  const outputs: CalcOutput[] = [
    {
      label: "Converted area",
      value: `${formatQuantity(r.result)} ${r.to.symbol}`,
      format: "text",
      highlight: true,
      hint: `1 ${r.from.symbol} = ${formatQuantity(r.factor)} ${r.to.symbol}`,
    },
    { label: "Square feet", value: formatQuantity(r.sqft), format: "text", unit: "sq ft" },
    { label: "Square meters", value: formatQuantity(r.sqm), format: "text", unit: "sq m" },
    { label: "Acres", value: formatQuantity(r.acres), format: "text", unit: "acre" },
    { label: "Hectares", value: formatQuantity(r.hectares), format: "text", unit: "ha" },
  ];
  if (r.bigha !== null) outputs.push({ label: "Bigha", value: formatQuantity(r.bigha), format: "text", unit: "bigha", hint: `at ${formatQuantity(bighaSize)} sq ft per bigha` });

  const sqmPerFrom = r.value > 0 ? r.sqm / r.value : 0;
  const steps =
    r.value > 0
      ? [
          `${formatQuantity(r.value)} ${r.from.symbol} × ${formatQuantity(sqmPerFrom)} sq m per ${r.from.symbol} = ${formatQuantity(r.sqm)} sq m`,
          `${formatQuantity(r.sqm)} sq m ÷ ${formatQuantity(r.result > 0 ? r.sqm / r.result : 0)} sq m per ${r.to.symbol} = ${formatQuantity(r.result)} ${r.to.symbol}`,
        ]
      : undefined;

  return {
    outputs,
    table: {
      title: "The same area in every unit",
      columns: ["Unit", "Value", "1 unit in sq ft"],
      rows: r.rows.map((x) => [`${x.label} (${x.symbol})`, formatQuantity(x.value), formatQuantity(x.sqftPerUnit)]),
      maxHeight: 420,
    },
    notes: [
      "Gaj is another name for the square yard, which is 9 square feet. Cent (decimal) is 1/100 of an acre and guntha is 1/40 of an acre.",
      "Bigha, katha, biswa and similar units are local. The table lists commonly cited bigha sizes side by side so you can see how much they differ. Confirm the legal size and area in your sale deed or land records before relying on a conversion.",
      "Ground (2,400 sq ft) is used mainly in Tamil Nadu, kanal and marla in Punjab, Haryana and Pakistan, and ankanam (72 sq ft) in Andhra Pradesh and Telangana.",
    ],
    steps,
  };
}

export default function AreaConversionCalculator() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="area-conversion-calculator"
      resultsTitle="Conversion"
      formula={
        <>
          <p>Every unit is defined by its size in square meters, so a conversion is two steps: area × (sq m per source unit) ÷ (sq m per target unit).</p>
          <p>
            Exact definitions used: 1 sq ft = 0.09290304 sq m, 1 sq yd = 9 sq ft, 1 acre = 43,560 sq ft = 4,046.8564 sq m, 1 hectare = 10,000 sq m,
            1 guntha = 1,089 sq ft, 1 cent = 435.6 sq ft, 1 ground = 2,400 sq ft, 1 kanal = 5,445 sq ft, 1 marla = 272.25 sq ft and 1 ankanam =
            72 sq ft. A bigha uses the size you select.
          </p>
        </>
      }
    />
  );
}
