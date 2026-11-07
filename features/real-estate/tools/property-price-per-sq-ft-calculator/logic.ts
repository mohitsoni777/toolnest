import { SQM_PER_SQFT, convertArea, getAreaUnit } from "../../_shared/real-estate-p0-1/area";

/** Area units offered in the tool. Bigha is left out because its size differs by region. */
export const PRICE_UNIT_IDS = ["ft2", "m2", "yd2", "acre", "ha", "guntha", "cent", "ground", "kanal", "marla"];

export interface PriceSqftInput {
  price: number;
  area: number;
  /** Unit id of `area` and `carpetArea`, such as "ft2". */
  unit: string;
  carpetArea: number | null;
  /** Charges payable on top of the price: parking, club, deposits, taxes. */
  extras: number;
  /** Local average rate per sq ft, for comparison. */
  marketRate: number | null;
}

export interface UnitPrice {
  id: string;
  label: string;
  symbol: string;
  /** The area expressed in this unit. */
  area: number;
  /** Total price divided by that area. */
  pricePerUnit: number;
}

export interface PriceSqftResult {
  areaSqft: number;
  perSqft: number;
  perSqm: number;
  perSqyd: number;
  carpetSqft: number | null;
  perCarpetSqft: number | null;
  /** Carpet area as a share of the area entered, in percent. */
  carpetSharePct: number | null;
  allInPerSqft: number | null;
  /** Percent above (+) or below (−) the market rate. */
  marketDiffPct: number | null;
  priceAtMarket: number | null;
  /** Total price minus the price at the market rate. */
  marketDiff: number | null;
  perUnit: UnitPrice[];
}

export class PriceSqftError extends Error {}

export function pricePerSqft(i: PriceSqftInput): PriceSqftResult {
  if (!(i.price > 0)) throw new PriceSqftError("Enter a total price greater than zero.");
  if (!(i.area > 0)) throw new PriceSqftError("Enter an area greater than zero.");
  if (!getAreaUnit(i.unit)) throw new PriceSqftError("Choose an area unit.");
  const areaSqft = convertArea(i.area, i.unit, "ft2", null);
  if (areaSqft === null || !(areaSqft > 0)) throw new PriceSqftError("That area unit cannot be converted.");

  const perSqft = i.price / areaSqft;
  const carpetSqft = i.carpetArea !== null && i.carpetArea > 0 ? convertArea(i.carpetArea, i.unit, "ft2", null) : null;
  const extras = Math.max(0, i.extras);
  const market = i.marketRate !== null && i.marketRate > 0 ? i.marketRate : null;

  const perUnit = PRICE_UNIT_IDS.flatMap((id) => {
    const unit = getAreaUnit(id);
    const a = convertArea(i.area, i.unit, id, null);
    if (!unit || a === null || !(a > 0)) return [];
    return [{ id, label: unit.label, symbol: unit.symbol, area: a, pricePerUnit: i.price / a }];
  });

  return {
    areaSqft,
    perSqft,
    perSqm: perSqft / SQM_PER_SQFT,
    perSqyd: perSqft * 9,
    carpetSqft,
    perCarpetSqft: carpetSqft !== null && carpetSqft > 0 ? i.price / carpetSqft : null,
    carpetSharePct: carpetSqft !== null ? (carpetSqft / areaSqft) * 100 : null,
    allInPerSqft: extras > 0 ? (i.price + extras) / areaSqft : null,
    marketDiffPct: market !== null ? ((perSqft - market) / market) * 100 : null,
    priceAtMarket: market !== null ? market * areaSqft : null,
    marketDiff: market !== null ? i.price - market * areaSqft : null,
    perUnit,
  };
}
