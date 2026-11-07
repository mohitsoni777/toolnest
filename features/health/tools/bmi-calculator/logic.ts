import {
  BMI_BANDS,
  bandWeightRangeKg,
  bmi,
  classifyBmi,
  distanceToHealthyRange,
  healthyWeightRangeKg,
  type BmiBand,
  type BmiScheme,
} from "../../_shared/health-p0-1/formulas";

export interface BmiInput {
  weightKg: number;
  heightCm: number;
  scheme: BmiScheme;
  /** Optional: used only to warn that adult categories do not apply to children and teens. */
  ageYears: number | null;
}

export interface BandRow {
  band: BmiBand;
  minKg: number | null;
  maxKg: number | null;
  current: boolean;
}

export interface BmiResult {
  bmi: number;
  band: BmiBand;
  /** Weight range (kg) that falls in the normal band at this height. */
  healthy: { minKg: number; maxKg: number };
  distance: { direction: "lose" | "gain" | "none"; kg: number };
  /** BMI divided by 25, the upper limit of the WHO normal range. */
  prime: number;
  rows: BandRow[];
  isMinor: boolean;
}

/** Returns a plain-language problem with the inputs, or null when they are usable. */
export function checkBmiInput(i: { weightKg: number; heightCm: number }): string | null {
  if (!(i.heightCm >= 50 && i.heightCm <= 272)) return "Height must be between 50 cm (1 ft 8 in) and 272 cm (8 ft 11 in).";
  if (!(i.weightKg >= 2 && i.weightKg <= 650)) return "Weight must be between 2 kg (4.4 lb) and 650 kg (1,433 lb).";
  return null;
}

export function calculateBmi(i: BmiInput): BmiResult {
  const value = bmi(i.weightKg, i.heightCm);
  const band = classifyBmi(value, i.scheme);
  return {
    bmi: value,
    band,
    healthy: healthyWeightRangeKg(i.heightCm, i.scheme),
    distance: distanceToHealthyRange(i.weightKg, i.heightCm, i.scheme),
    prime: value / 25,
    rows: BMI_BANDS[i.scheme].map((b) => ({ band: b, ...bandWeightRangeKg(b, i.heightCm), current: b.id === band.id })),
    isMinor: i.ageYears !== null && i.ageYears < 18,
  };
}
