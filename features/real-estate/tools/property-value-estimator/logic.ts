import { convertArea, getAreaUnit } from "../../_shared/real-estate-p0-1/area";

export const LOCATION_FACTORS = [
  { value: "prime", label: "Prime location (+20%)", pct: 20 },
  { value: "good", label: "Better than average (+10%)", pct: 10 },
  { value: "average", label: "Average for the area (0%)", pct: 0 },
  { value: "below", label: "Below average (−10%)", pct: -10 },
  { value: "poor", label: "Poor or remote (−20%)", pct: -20 },
  { value: "custom", label: "Custom percentage", pct: 0 },
] as const;

export const CONDITIONS = [
  { value: "excellent", label: "Excellent or recently renovated (+5%)", pct: 5 },
  { value: "good", label: "Good (0%)", pct: 0 },
  { value: "repairs", label: "Needs minor repairs (−5%)", pct: -5 },
  { value: "renovation", label: "Needs major renovation (−12%)", pct: -12 },
] as const;

/** Age depreciation never removes more than this share of the base value, because land and location keep their worth. */
export const MAX_AGE_DEPRECIATION_PCT = 30;

export interface ValueInput {
  area: number;
  /** Unit id of `area`, for example "ft2". */
  unit: string;
  /** Market rate per sq ft for comparable properties. */
  ratePerSqft: number;
  locationPct: number;
  conditionPct: number;
  ageYears: number;
  depreciationPerYearPct: number;
  /** Other premium (+) or discount (−) in percent, such as view, floor or parking. */
  otherPct: number;
  /** Fixed amounts added to the value: parking, furnishing, fittings. */
  addOns: number;
  /** The range shown around the estimate, in percent either side. */
  marginPct: number;
}

export interface ValueStep {
  key: "location" | "condition" | "age" | "other" | "addons";
  label: string;
  /** Percent of the base value, or null for a fixed amount. */
  pct: number | null;
  amount: number;
}

export interface ValueEstimate {
  areaSqft: number;
  baseValue: number;
  steps: ValueStep[];
  /** Sum of all adjustments. */
  adjustment: number;
  value: number;
  low: number;
  high: number;
  /** Estimated value per sq ft, after adjustments. */
  effectiveRate: number;
  /** Net change from the base value, in percent. */
  netPct: number;
}

export class ValueError extends Error {}

export function estimateValue(i: ValueInput): ValueEstimate {
  if (!getAreaUnit(i.unit)) throw new ValueError("Choose an area unit.");
  if (!(i.area > 0)) throw new ValueError("Enter an area greater than zero.");
  if (!(i.ratePerSqft > 0)) throw new ValueError("Enter a market rate per sq ft greater than zero.");
  const areaSqft = convertArea(i.area, i.unit, "ft2", null);
  if (areaSqft === null) throw new ValueError("That area unit cannot be converted.");

  const baseValue = areaSqft * i.ratePerSqft;
  const agePct = -Math.min(Math.max(0, i.ageYears) * Math.max(0, i.depreciationPerYearPct), MAX_AGE_DEPRECIATION_PCT);
  const steps: ValueStep[] = [
    { key: "location", label: "Location", pct: i.locationPct, amount: (baseValue * i.locationPct) / 100 },
    { key: "condition", label: "Condition", pct: i.conditionPct, amount: (baseValue * i.conditionPct) / 100 },
    { key: "age", label: "Age", pct: agePct, amount: (baseValue * agePct) / 100 },
    { key: "other", label: "Other premium or discount", pct: i.otherPct, amount: (baseValue * i.otherPct) / 100 },
    { key: "addons", label: "Add-ons", pct: null, amount: Math.max(0, i.addOns) },
  ];
  const adjustment = steps.reduce((s, x) => s + x.amount, 0);
  const value = baseValue + adjustment;
  if (!(value > 0)) throw new ValueError("The adjustments reduce the value to zero or below. Check the percentages you entered.");
  const margin = Math.max(0, i.marginPct) / 100;

  return {
    areaSqft,
    baseValue,
    steps,
    adjustment,
    value,
    low: value * (1 - margin),
    high: value * (1 + margin),
    effectiveRate: value / areaSqft,
    netPct: (adjustment / baseValue) * 100,
  };
}
