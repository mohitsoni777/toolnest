/**
 * Unit helpers shared by the Health & Fitness tools (batch health-p0-1).
 * Pure functions: no React, no DOM, safe to import from meta files and tests.
 */

export type UnitSystem = "metric" | "imperial";

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;
export const KM_PER_MI = 1.609344;
export const ML_PER_US_FL_OZ = 29.5735295625;

export const lbToKg = (lb: number): number => lb * KG_PER_LB;
export const kgToLb = (kg: number): number => kg / KG_PER_LB;
export const inToCm = (inches: number): number => inches * CM_PER_IN;
export const cmToIn = (cm: number): number => cm / CM_PER_IN;
export const ftInToCm = (feet: number, inches: number): number => (feet * 12 + inches) * CM_PER_IN;
export const kmToMi = (km: number): number => km / KM_PER_MI;
export const miToKm = (mi: number): number => mi * KM_PER_MI;
export const mlToFlOz = (ml: number): number => ml / ML_PER_US_FL_OZ;

/** Splits centimeters into whole feet and inches (to 0.1 in), carrying 12 in into the next foot. */
export function cmToFtIn(cm: number): { ft: number; inch: number } {
  const tenths = Math.round((cm / CM_PER_IN) * 10);
  const ft = Math.floor(tenths / 120);
  return { ft, inch: (tenths - ft * 120) / 10 };
}

export const weightUnit = (system: UnitSystem): string => (system === "imperial" ? "lb" : "kg");
export const lengthUnit = (system: UnitSystem): string => (system === "imperial" ? "in" : "cm");

/** Converts a weight in kilograms into the unit system's own unit. */
export const kgIn = (kg: number, system: UnitSystem): number => (system === "imperial" ? kgToLb(kg) : kg);

/** "70 kg" or "154.3 lb", rounded to `decimals` places with trailing zeros removed. */
export function weightText(kg: number, system: UnitSystem, decimals = 1): string {
  return `${trimNumber(kgIn(kg, system), decimals)} ${weightUnit(system)}`;
}

/** "170 cm" or "5 ft 7 in". */
export function heightText(cm: number, system: UnitSystem): string {
  if (system === "metric") return `${trimNumber(cm, 1)} cm`;
  const { ft, inch } = cmToFtIn(cm);
  return `${ft} ft ${trimNumber(inch, 1)} in`;
}

/** Rounds to `decimals` places and drops trailing zeros: 70.0 -> "70", 70.25 -> "70.3" (1 dp). */
export function trimNumber(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return "—";
  const f = 10 ** decimals;
  const r = Math.round((n + Number.EPSILON) * f) / f;
  return r.toLocaleString("en-US", { maximumFractionDigits: decimals });
}

/** Fixed number of decimals with thousands separators: fixedNumber(72, 1) -> "72.0". */
export function fixedNumber(n: number, decimals = 1): string {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** Rounds `n` to the nearest multiple of `step` (step > 0). */
export function roundToStep(n: number, step: number): number {
  return step > 0 ? Math.round(n / step) * step : n;
}
