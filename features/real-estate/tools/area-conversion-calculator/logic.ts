import { AREA_UNITS, BIGHA_PRESETS, SQM_PER_SQFT, convertArea, getAreaUnit, type AreaUnit } from "../../_shared/real-estate-p0-1/area";

export interface AreaRow {
  key: string;
  label: string;
  symbol: string;
  /** The converted area expressed in this unit. */
  value: number;
  /** Square feet in one of this unit. */
  sqftPerUnit: number;
}

export interface AreaConversion {
  from: AreaUnit;
  to: AreaUnit;
  value: number;
  /** The converted value in the target unit. */
  result: number;
  /** How many target units make one source unit. */
  factor: number;
  sqft: number;
  sqm: number;
  acres: number;
  hectares: number;
  /** The area in the selected bigha size, or null when no size is set. */
  bigha: number | null;
  rows: AreaRow[];
}

export class AreaConversionError extends Error {}

/**
 * Converts an area and builds the table of every unit. Bigha is listed once per commonly cited
 * regional size, and once more for the size you selected, because it has no single definition.
 */
export function convertAreaTable(value: number, from: string, to: string, bighaSqftValue: number | null): AreaConversion {
  const fromUnit = getAreaUnit(from);
  const toUnit = getAreaUnit(to);
  if (!fromUnit || !toUnit) throw new AreaConversionError("Choose both area units.");
  if (!Number.isFinite(value) || value < 0) throw new AreaConversionError("Enter an area of zero or more.");
  if ((from === "bigha" || to === "bigha") && bighaSqftValue === null) {
    throw new AreaConversionError("Bigha has no single size. Pick a regional size or enter the square feet in one bigha.");
  }

  const result = convertArea(value, from, to, bighaSqftValue);
  const factor = convertArea(1, from, to, bighaSqftValue);
  const sqft = convertArea(value, from, "ft2", bighaSqftValue);
  const sqm = convertArea(value, from, "m2", bighaSqftValue);
  if (result === null || factor === null || sqft === null || sqm === null) throw new AreaConversionError("This conversion needs a bigha size.");

  const rows: AreaRow[] = [];
  for (const u of AREA_UNITS) {
    if (u.id === "bigha") continue;
    rows.push({ key: u.id, label: u.label, symbol: u.symbol, value: sqm / u.sqm, sqftPerUnit: u.sqm / SQM_PER_SQFT });
  }
  for (const p of BIGHA_PRESETS) {
    if (p.sqft === null) continue;
    rows.push({ key: `bigha-${p.value}`, label: `Bigha (${p.short})`, symbol: "bigha", value: sqft / p.sqft, sqftPerUnit: p.sqft });
  }
  if (bighaSqftValue !== null && !BIGHA_PRESETS.some((p) => p.sqft === bighaSqftValue)) {
    rows.push({ key: "bigha-custom", label: "Bigha (your size)", symbol: "bigha", value: sqft / bighaSqftValue, sqftPerUnit: bighaSqftValue });
  }

  return {
    from: fromUnit,
    to: toUnit,
    value,
    result,
    factor,
    sqft,
    sqm,
    acres: sqm / (getAreaUnit("acre")?.sqm ?? 4046.8564224),
    hectares: sqm / 10_000,
    bigha: bighaSqftValue !== null ? sqft / bighaSqftValue : null,
    rows,
  };
}
