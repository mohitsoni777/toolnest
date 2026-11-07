import type { Crop } from "../../_shared/agriculture-p0-1/crops";
import { sqmPerUnit, type AreaUnitId, type LandContext } from "../../_shared/agriculture-p0-1/units";

export interface YieldUnit {
  id: string;
  label: string;
  /** Kilograms in one unit of mass (quintal = 100 kg). */
  kg: number;
  /** Area the yield is quoted per. */
  area: AreaUnitId;
}

export const YIELD_UNITS: YieldUnit[] = [
  { id: "q/ha", label: "quintal / ha", kg: 100, area: "ha" },
  { id: "t/ha", label: "tonne / ha", kg: 1000, area: "ha" },
  { id: "kg/ha", label: "kg / ha", kg: 1, area: "ha" },
  { id: "q/acre", label: "quintal / acre", kg: 100, area: "acre" },
  { id: "t/acre", label: "tonne / acre", kg: 1000, area: "acre" },
  { id: "kg/acre", label: "kg / acre", kg: 1, area: "acre" },
  { id: "q/bigha", label: "quintal / bigha", kg: 100, area: "bigha" },
  { id: "kg/bigha", label: "kg / bigha", kg: 1, area: "bigha" },
  { id: "kg/guntha", label: "kg / guntha", kg: 1, area: "guntha" },
];

export function yieldUnit(id: string): YieldUnit {
  return YIELD_UNITS.find((u) => u.id === id) ?? YIELD_UNITS[0];
}

/** True when the yield is quoted per bigha, which depends on the selected region. */
export function isLocalYieldUnit(id: string): boolean {
  return YIELD_UNITS.some((u) => u.id === id && u.area === "bigha");
}

/** Converts a yield in any supported unit to kilograms per hectare. */
export function yieldToKgPerHa(value: number, unitId: string, ctx: LandContext): number {
  const u = yieldUnit(unitId);
  const hectaresPerUnit = sqmPerUnit(u.area, ctx) / 10_000;
  return (value * u.kg) / hectaresPerUnit;
}

/** The reverse: a kg/ha figure expressed in the given yield unit. */
export function kgPerHaToUnit(kgPerHa: number, unitId: string, ctx: LandContext): number {
  const u = yieldUnit(unitId);
  const hectaresPerUnit = sqmPerUnit(u.area, ctx) / 10_000;
  return (kgPerHa * hectaresPerUnit) / u.kg;
}

/** Weight at the standard moisture divided by weight as weighed. Both moistures are percentages. */
export function moistureFactor(now: number | null, standard: number | null): number {
  if (now === null || standard === null) return 1;
  if (now < 0 || now >= 100 || standard < 0 || standard >= 100) throw new Error("Moisture must be between 0% and 99%.");
  return (100 - now) / (100 - standard);
}

export interface HarvestInput {
  areaHa: number;
  yieldKgHa: number;
  lossPct: number;
  moistureNow: number | null;
  moistureStd: number | null;
}

export interface HarvestResult {
  grossKg: number;
  adjustedKg: number;
  lossKg: number;
  netKg: number;
  moistureFactor: number;
}

export function harvest(i: HarvestInput): HarvestResult {
  if (i.lossPct < 0 || i.lossPct >= 100) throw new Error("Harvest loss must be between 0% and 99%.");
  const grossKg = i.areaHa * i.yieldKgHa;
  const factor = moistureFactor(i.moistureNow, i.moistureStd);
  const adjustedKg = grossKg * factor;
  const lossKg = adjustedKg * (i.lossPct / 100);
  return { grossKg, adjustedKg, lossKg, netKg: adjustedKg - lossKg, moistureFactor: factor };
}

export function bagsNeeded(netKg: number, bagKg: number): number {
  if (!(bagKg > 0)) return 0;
  return Math.ceil(netKg / bagKg - 1e-9);
}

export interface Scenario {
  label: string;
  qPerHa: number;
}

/** Low, typical and good-management yields of a crop in quintals per hectare. */
export function scenarios(crop: Crop): Scenario[] {
  return [
    { label: "Low", qPerHa: crop.yieldQ[0] },
    { label: "Typical", qPerHa: crop.yieldQ[1] },
    { label: "Good management", qPerHa: crop.yieldQ[2] },
  ];
}

export type Plausibility = "ok" | "very-high" | "very-low";

/** Flags a yield that is far outside the crop's usual range, which usually means a unit mistake. */
export function plausibility(qPerHa: number, crop: Crop): Plausibility {
  if (qPerHa > crop.yieldQ[2] * 1.6) return "very-high";
  if (qPerHa < crop.yieldQ[0] * 0.4) return "very-low";
  return "ok";
}
