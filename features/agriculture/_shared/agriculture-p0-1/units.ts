/**
 * Land-area and length units for farm tools, including Indian local units.
 *
 * Exact units (acre, hectare, guntha, cent, kanal, marla, ground, sq ft, sq yd) have fixed sizes.
 * Bigha, biswa and katha are NOT standardized: they differ between states and even districts,
 * so they are resolved through a region table plus a fully custom option. The region values are
 * commonly cited measures (for example from state revenue practice summarized in public
 * references); land records always take precedence.
 */

export const SQM_PER_SQFT = 0.09290304;
export const SQM_PER_SQYD = 0.83612736;
export const SQM_PER_ACRE = 4046.8564224;
export const SQM_PER_HECTARE = 10_000;

export type AreaUnitId =
  | "acre"
  | "ha"
  | "bigha"
  | "biswa"
  | "katha"
  | "guntha"
  | "cent"
  | "kanal"
  | "marla"
  | "ground"
  | "m2"
  | "ft2"
  | "yd2"
  | "km2";

export interface AreaUnit {
  id: AreaUnitId;
  /** Label used in unit pickers. */
  label: string;
  /** Short symbol used in tables and sentences. */
  symbol: string;
  /** Size in m²; null when it depends on the selected region (bigha, biswa, katha). */
  sqm: number | null;
  /** Where the unit is used and how it is defined. */
  note: string;
}

export const AREA_UNITS: AreaUnit[] = [
  { id: "acre", label: "Acre", symbol: "acre", sqm: SQM_PER_ACRE, note: "43,560 sq ft. Called killa in Punjab and Haryana." },
  { id: "ha", label: "Hectare", symbol: "ha", sqm: SQM_PER_HECTARE, note: "10,000 m² (2.471 acres)." },
  { id: "bigha", label: "Bigha", symbol: "bigha", sqm: null, note: "Varies by state and district. Pick a region or enter your own size." },
  { id: "biswa", label: "Biswa", symbol: "biswa", sqm: null, note: "One twentieth of a bigha." },
  { id: "katha", label: "Katha", symbol: "katha", sqm: null, note: "Used in Bihar, West Bengal, Assam, Bangladesh and Nepal; its size follows the bigha." },
  { id: "guntha", label: "Guntha / Gunta", symbol: "guntha", sqm: 1089 * SQM_PER_SQFT, note: "1/40 acre (1,089 sq ft). Maharashtra, Gujarat, Karnataka, Telangana, Andhra Pradesh." },
  { id: "cent", label: "Cent / Decimal", symbol: "cent", sqm: 435.6 * SQM_PER_SQFT, note: "1/100 acre (435.6 sq ft). Kerala, Tamil Nadu, Andhra Pradesh; called decimal in Bengal, Bihar and Odisha." },
  { id: "kanal", label: "Kanal", symbol: "kanal", sqm: 5445 * SQM_PER_SQFT, note: "1/8 acre (5,445 sq ft). Punjab, Haryana, Himachal Pradesh, Jammu & Kashmir, Pakistan." },
  { id: "marla", label: "Marla", symbol: "marla", sqm: 272.25 * SQM_PER_SQFT, note: "1/20 kanal (272.25 sq ft)." },
  { id: "ground", label: "Ground", symbol: "ground", sqm: 2400 * SQM_PER_SQFT, note: "2,400 sq ft. Tamil Nadu." },
  { id: "m2", label: "Sq m", symbol: "m²", sqm: 1, note: "Square meter." },
  { id: "ft2", label: "Sq ft", symbol: "sq ft", sqm: SQM_PER_SQFT, note: "Square foot." },
  { id: "yd2", label: "Sq yd (gaj)", symbol: "sq yd", sqm: SQM_PER_SQYD, note: "Square yard, called gaj in North India." },
  { id: "km2", label: "Sq km", symbol: "km²", sqm: 1_000_000, note: "Square kilometer." },
];

const UNIT_BY_ID = new Map(AREA_UNITS.map((u) => [u.id, u]));

export function isAreaUnit(id: string): id is AreaUnitId {
  return UNIT_BY_ID.has(id as AreaUnitId);
}

export function areaUnit(id: AreaUnitId): AreaUnit {
  const u = UNIT_BY_ID.get(id);
  if (!u) throw new Error(`Unknown area unit ${id}`);
  return u;
}

/** Bigha, biswa and katha have no single national size. */
export function isLocalUnit(id: string): boolean {
  return id === "bigha" || id === "biswa" || id === "katha";
}

/** Options for a unit picker (kit number fields with `units`). */
export const AREA_UNIT_CHOICES: { value: string; label: string }[] = AREA_UNITS.map((u) => ({ value: u.id, label: u.label }));

/** Units that have a fixed size; used when someone types the size of their own bigha. */
export const FIXED_AREA_UNIT_CHOICES: { value: string; label: string }[] = AREA_UNITS.filter((u) => u.sqm !== null && u.id !== "km2").map((u) => ({
  value: u.id,
  label: u.label,
}));

export interface BighaRegion {
  id: string;
  label: string;
  /** Size of one bigha in square feet (commonly cited value). null for the custom entry. */
  bighaSqft: number | null;
  /** Katha in one bigha where katha is a land unit; null elsewhere. */
  kathaPerBigha: number | null;
  /** How the unit is defined there, shown to the user. */
  note: string;
}

export const BIGHA_REGIONS: BighaRegion[] = [
  {
    id: "up",
    label: "Uttar Pradesh (pucca bigha)",
    bighaSqft: 27_225,
    kathaPerBigha: null,
    note: "3,025 sq yd (165 ft × 165 ft); 1 bigha = 20 biswa. Some districts use a smaller kachha bigha, so check your khatauni.",
  },
  {
    id: "bihar",
    label: "Bihar",
    bighaSqft: 27_225,
    kathaPerBigha: 20,
    note: "3,025 sq yd; 1 bigha = 20 katha and 1 katha = 20 dhur (about 1,361 sq ft).",
  },
  {
    id: "rajasthan-pucca",
    label: "Rajasthan (pucca bigha)",
    bighaSqft: 27_225,
    kathaPerBigha: null,
    note: "3,025 sq yd (0.625 acre); used in official records in most of eastern and central Rajasthan.",
  },
  {
    id: "rajasthan-kachha",
    label: "Rajasthan (kachha bigha)",
    bighaSqft: 17_424,
    kathaPerBigha: null,
    note: "1,936 sq yd (0.4 acre); still common in western Rajasthan.",
  },
  {
    id: "gujarat",
    label: "Gujarat",
    bighaSqft: 17_424,
    kathaPerBigha: null,
    note: "1,936 sq yd, which is 16 guntha (0.4 acre).",
  },
  {
    id: "himachal",
    label: "Himachal Pradesh",
    bighaSqft: 8_712,
    kathaPerBigha: null,
    note: "One fifth of an acre (968 sq yd), so 5 bigha = 1 acre; 1 bigha = 20 biswa.",
  },
  {
    id: "west-bengal",
    label: "West Bengal",
    bighaSqft: 14_400,
    kathaPerBigha: 20,
    note: "1,600 sq yd (about 33 decimal); 1 bigha = 20 katha of 720 sq ft.",
  },
  {
    id: "assam",
    label: "Assam",
    bighaSqft: 14_400,
    kathaPerBigha: 5,
    note: "1,600 sq yd; 1 bigha = 5 katha of 2,880 sq ft, and 1 katha = 20 lessa.",
  },
  {
    id: "bangladesh",
    label: "Bangladesh",
    bighaSqft: 14_400,
    kathaPerBigha: 20,
    note: "1,600 sq yd; 1 bigha = 20 katha of 720 sq ft.",
  },
  {
    id: "nepal-terai",
    label: "Nepal (Terai)",
    bighaSqft: 72_900,
    kathaPerBigha: 20,
    note: "About 6,773 m²; 1 bigha = 20 katha and 1 katha = 20 dhur.",
  },
  {
    id: "custom",
    label: "Custom (enter my own)",
    bighaSqft: null,
    kathaPerBigha: null,
    note: "Use the size printed in your own land records.",
  },
];

export const DEFAULT_REGION = "up";

export function getRegion(id: string): BighaRegion {
  return BIGHA_REGIONS.find((r) => r.id === id) ?? BIGHA_REGIONS[0];
}

/** Everything needed to turn bigha, biswa and katha into square meters. */
export interface LandContext {
  regionId: string;
  /** Size of one bigha in m² when regionId is "custom". */
  customBighaSqm: number | null;
  customBiswaPerBigha: number;
  customKathaPerBigha: number;
}

export function defaultLandContext(): LandContext {
  return { regionId: DEFAULT_REGION, customBighaSqm: 27_225 * SQM_PER_SQFT, customBiswaPerBigha: 20, customKathaPerBigha: 20 };
}

export function bighaSqm(ctx: LandContext): number {
  const region = getRegion(ctx.regionId);
  if (region.id === "custom") {
    if (!ctx.customBighaSqm || !(ctx.customBighaSqm > 0)) throw new Error("Enter the size of one bigha for your custom region.");
    return ctx.customBighaSqm;
  }
  return (region.bighaSqft as number) * SQM_PER_SQFT;
}

export function biswaPerBigha(ctx: LandContext): number {
  if (ctx.regionId === "custom") {
    if (!(ctx.customBiswaPerBigha > 0)) throw new Error("Enter how many biswa make one bigha (usually 20).");
    return ctx.customBiswaPerBigha;
  }
  return 20;
}

export function kathaPerBigha(ctx: LandContext): number {
  const region = getRegion(ctx.regionId);
  if (region.id === "custom") {
    if (!(ctx.customKathaPerBigha > 0)) throw new Error("Enter how many katha make one bigha.");
    return ctx.customKathaPerBigha;
  }
  if (region.kathaPerBigha === null) {
    throw new Error(`Katha is not a standard land unit in ${region.label}. Choose Bihar, West Bengal, Assam, Bangladesh, Nepal or Custom.`);
  }
  return region.kathaPerBigha;
}

/** Size of one unit in m². Throws a readable error when the unit is undefined for the region. */
export function sqmPerUnit(unit: AreaUnitId, ctx: LandContext): number {
  switch (unit) {
    case "bigha":
      return bighaSqm(ctx);
    case "biswa":
      return bighaSqm(ctx) / biswaPerBigha(ctx);
    case "katha":
      return bighaSqm(ctx) / kathaPerBigha(ctx);
    default: {
      const u = areaUnit(unit);
      return u.sqm as number;
    }
  }
}

export function toSqm(value: number, unit: AreaUnitId, ctx: LandContext): number {
  return value * sqmPerUnit(unit, ctx);
}

export function fromSqm(sqm: number, unit: AreaUnitId, ctx: LandContext): number {
  return sqm / sqmPerUnit(unit, ctx);
}

export function convertArea(value: number, from: AreaUnitId, to: AreaUnitId, ctx: LandContext): number {
  return fromSqm(toSqm(value, from, ctx), to, ctx);
}

export interface AreaValue {
  id: AreaUnitId;
  label: string;
  symbol: string;
  value: number;
}

/** The same area in every unit that is defined for the region (katha is skipped where undefined). */
export function areaInAllUnits(sqm: number, ctx: LandContext, ids: AreaUnitId[] = AREA_UNITS.map((u) => u.id)): AreaValue[] {
  const out: AreaValue[] = [];
  for (const id of ids) {
    try {
      const u = areaUnit(id);
      out.push({ id, label: u.label, symbol: u.symbol, value: fromSqm(sqm, id, ctx) });
    } catch {
      // unit not defined for this region
    }
  }
  return out;
}

/** One sentence describing which bigha was used, for notes under a result. */
export function describeRegion(ctx: LandContext): string {
  const region = getRegion(ctx.regionId);
  const sq = bighaSqm(ctx);
  const sqft = sq / SQM_PER_SQFT;
  const base = `1 bigha = ${Math.round(sqft).toLocaleString("en-US")} sq ft (${sq.toLocaleString("en-US", { maximumFractionDigits: 1 })} m²)`;
  return region.id === "custom" ? `Custom region: ${base}.` : `${region.label}: ${base}. ${region.note}`;
}

/** Length units for field dimensions. */
export interface LengthUnit {
  id: string;
  label: string;
  symbol: string;
  meters: number;
}

export const LENGTH_UNITS: LengthUnit[] = [
  { id: "m", label: "Meters", symbol: "m", meters: 1 },
  { id: "ft", label: "Feet", symbol: "ft", meters: 0.3048 },
  { id: "yd", label: "Yards (gaj)", symbol: "yd", meters: 0.9144 },
  { id: "chain", label: "Chains (66 ft)", symbol: "chain", meters: 20.1168 },
  { id: "km", label: "Kilometers", symbol: "km", meters: 1000 },
];

export function lengthUnit(id: string): LengthUnit {
  return LENGTH_UNITS.find((u) => u.id === id) ?? LENGTH_UNITS[0];
}
