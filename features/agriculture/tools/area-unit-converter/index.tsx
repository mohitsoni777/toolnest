"use client";

import { CalculatorTool, str, type CalcResult, type FieldDef, type Values } from "@/components/tool-kit";
import { SimpleTable } from "@/components/ui";
import { areaFields, readArea, regionFields } from "../../_shared/agriculture-p0-1/fields";
import { fmt, fmtSig } from "../../_shared/agriculture-p0-1/format";
import { AREA_UNIT_CHOICES, areaInAllUnits, areaUnit, describeRegion, isAreaUnit, isLocalUnit, sqmPerUnit } from "../../_shared/agriculture-p0-1/units";
import { bighaTable, conversionFactor } from "./logic";

const fields: FieldDef[] = [
  ...areaFields({ key: "value", label: "Area to convert", default: 1, defaultUnit: "acre", includeRegion: false }),
  { type: "select", key: "toUnit", label: "Convert to", default: "ha", options: AREA_UNIT_CHOICES },
  ...regionFields(["valueUnit", "toUnit"]),
];

const regionTable = (
  <div className="flex flex-col gap-2">
    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Bigha by region (commonly cited sizes)</p>
    <SimpleTable
      headers={["Region", "1 bigha in sq ft", "1 bigha in m²", "Acres per bigha", "Bigha per acre", "Sub-units"]}
      rows={bighaTable().map((r) => [r.label, fmt(r.sqft, 0), fmt(r.sqm, 1), fmt(r.acresPerBigha, 4), fmt(r.bighaPerAcre, 3), r.subunits])}
      align={["left", "right", "right", "right", "right", "left"]}
      maxHeight={360}
    />
    <p className="text-xs text-zinc-500 dark:text-zinc-400">
      Sizes differ between districts and between pucca and kachha measures. Treat these as a guide and confirm with your land records.
    </p>
  </div>
);

function compute(v: Values & { currency: string }): CalcResult {
  const from = str(v, "valueUnit", "acre");
  const to = str(v, "toUnit", "ha");
  if (!isAreaUnit(from) || !isAreaUnit(to)) return { error: "Choose both units." };
  const read = readArea(v, "value", "area");
  if (!read.ok) return { error: read.error };
  const { value, sqm, ctx } = read;

  const sizeFrom = sqmPerUnit(from, ctx);
  const sizeTo = sqmPerUnit(to, ctx);
  const converted = sqm / sizeTo;
  const factor = conversionFactor(from, to, ctx);
  const fromSym = areaUnit(from).symbol;
  const toSym = areaUnit(to).symbol;

  const all = areaInAllUnits(sqm, ctx);
  const notes: string[] = [];
  const usesLocal = isLocalUnit(from) || isLocalUnit(to);
  if (usesLocal) notes.push(describeRegion(ctx));
  notes.push("Acre, hectare, guntha, cent, kanal, marla, ground, square foot and square yard have fixed definitions. Bigha, biswa and katha depend on the region.");

  return {
    outputs: [
      {
        label: `${fmtSig(value)} ${fromSym} equals`,
        value: fmtSig(converted),
        unit: toSym,
        format: "text",
        highlight: true,
        hint: `${fmtSig(sqm)} m²`,
      },
      { label: "Conversion rate", value: `1 ${fromSym} = ${fmtSig(factor)} ${toSym}`, format: "text" },
      { label: "Reverse rate", value: `1 ${toSym} = ${fmtSig(1 / factor)} ${fromSym}`, format: "text" },
    ],
    table: {
      title: "Same area in every unit",
      columns: ["Unit", "Your area", "Size of 1 unit (m²)"],
      rows: all.map((a) => [a.label, fmtSig(a.value), fmtSig(sqmPerUnit(a.id, ctx))]),
      maxHeight: 480,
    },
    extra: regionTable,
    notes,
    steps: [
      `${fmtSig(value)} ${fromSym} × ${fmtSig(sizeFrom)} m² per ${fromSym} = ${fmtSig(sqm)} m²`,
      `${fmtSig(sqm)} m² ÷ ${fmtSig(sizeTo)} m² per ${toSym} = ${fmtSig(converted)} ${toSym}`,
    ],
  };
}

export default function AreaUnitConverter() {
  return (
    <CalculatorTool
      fields={fields}
      compute={compute}
      storageKey="area-unit-converter"
      resultsTitle="Converted area"
      formula={
        <>
          <p>
            Every unit is converted through square meters: area in m² = value × size of the starting unit, and the answer = area in m² ÷ size of the target
            unit.
          </p>
          <p>
            Exact sizes: 1 acre = 4,046.8564224 m² (43,560 sq ft), 1 hectare = 10,000 m², 1 guntha = 1/40 acre, 1 cent = 1/100 acre, 1 kanal = 1/8 acre, 1
            marla = 1/160 acre, 1 ground = 2,400 sq ft, 1 sq yd (gaj) = 9 sq ft. Biswa is 1/20 bigha, and katha is a fixed fraction of the bigha in the regions
            that use it.
          </p>
        </>
      }
    />
  );
}
