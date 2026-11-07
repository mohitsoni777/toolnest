/**
 * Land and floor area units, including the Indian units used in property deals.
 * Factors come from lib/units where it defines the unit. Bigha is not a fixed unit:
 * its size depends on the state, so callers pass the size in square feet.
 */
import { UNIT_CATEGORIES } from "../../../../lib/units";

export const SQM_PER_SQFT = 0.09290304;

export interface AreaUnit {
  id: string;
  label: string;
  symbol: string;
  /** Square meters in one unit. NaN for bigha, which needs a size. */
  sqm: number;
}

const lib = new Map(UNIT_CATEGORIES.area.units.map((u) => [u.id, u]));

function fromLib(id: string, label: string, symbol: string): AreaUnit {
  const u = lib.get(id);
  if (!u) throw new Error(`lib/units has no area unit "${id}"`);
  return { id, label, symbol, sqm: u.toBase(1) };
}

export const AREA_UNITS: AreaUnit[] = [
  fromLib("ft2", "Square foot", "sq ft"),
  fromLib("m2", "Square meter", "sq m"),
  fromLib("yd2", "Square yard (gaj)", "sq yd"),
  fromLib("acre", "Acre", "acre"),
  fromLib("ha", "Hectare", "ha"),
  fromLib("are", "Are", "are"),
  fromLib("guntha", "Guntha", "guntha"),
  fromLib("cent", "Cent (decimal)", "cent"),
  fromLib("ground", "Ground", "ground"),
  fromLib("kanal", "Kanal", "kanal"),
  fromLib("marla", "Marla", "marla"),
  { id: "ankanam", label: "Ankanam (72 sq ft)", symbol: "ankanam", sqm: 72 * SQM_PER_SQFT },
  { id: "bigha", label: "Bigha (size set below)", symbol: "bigha", sqm: Number.NaN },
  fromLib("km2", "Square kilometer", "sq km"),
  fromLib("mi2", "Square mile", "sq mi"),
];

export interface BighaPreset {
  value: string;
  label: string;
  /** Short name used in tables, e.g. "Assam". */
  short: string;
  /** Square feet in one bigha, or null for a custom size. */
  sqft: number | null;
}

/** Commonly cited sizes. A bigha varies by state, district and land type, so users must confirm it locally. */
export const BIGHA_PRESETS: BighaPreset[] = [
  { value: "pucca", label: "Pucca bigha: 27,225 sq ft (3,025 sq yd)", short: "Pucca", sqft: 27225 },
  { value: "gujarat", label: "Gujarat vigha: 17,424 sq ft (16 guntha)", short: "Gujarat vigha", sqft: 17424 },
  { value: "assam", label: "Assam bigha: 14,400 sq ft (1,600 sq yd)", short: "Assam", sqft: 14400 },
  { value: "nepal", label: "Nepal (Terai) bigha: 72,900 sq ft", short: "Nepal Terai", sqft: 72900 },
  { value: "custom", label: "Custom: enter sq ft per bigha", short: "Custom", sqft: null },
];

export const DEFAULT_BIGHA_SQFT = 27225;

/** Square feet in one bigha for a preset id; custom (or unknown) presets use `customSqft`. */
export function bighaSqft(preset: string, customSqft: number | null): number | null {
  const p = BIGHA_PRESETS.find((b) => b.value === preset);
  if (p && p.sqft !== null) return p.sqft;
  return customSqft !== null && customSqft > 0 ? customSqft : null;
}

export function getAreaUnit(id: string): AreaUnit | undefined {
  return AREA_UNITS.find((u) => u.id === id);
}

/** Square meters in one `id`. `bighaSqftValue` is only needed for bigha. Returns null when the size is unknown. */
export function sqmPerUnit(id: string, bighaSqftValue: number | null): number | null {
  const u = getAreaUnit(id);
  if (!u) return null;
  if (id === "bigha") return bighaSqftValue !== null ? bighaSqftValue * SQM_PER_SQFT : null;
  return u.sqm;
}

/** Converts an area between two units. Returns null if a bigha size is needed but missing. */
export function convertArea(value: number, from: string, to: string, bighaSqftValue: number | null): number | null {
  // Converting to the same unit must return the value untouched, without floating-point noise.
  if (from === to && getAreaUnit(from)) return value;
  const a = sqmPerUnit(from, bighaSqftValue);
  const b = sqmPerUnit(to, bighaSqftValue);
  if (a === null || b === null) return null;
  return (value * a) / b;
}

export function toSqft(value: number, unit: string, bighaSqftValue: number | null = null): number | null {
  return convertArea(value, unit, "ft2", bighaSqftValue);
}

export function areaUnitOptions(ids?: string[]): { value: string; label: string }[] {
  const list = ids ? AREA_UNITS.filter((u) => ids.includes(u.id)) : AREA_UNITS;
  return list.map((u) => ({ value: u.id, label: `${u.label}` }));
}
