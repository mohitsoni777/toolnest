import { bmi as bmiOf, type Sex } from "../../_shared/health-p0-1/formulas";
import { cmToIn } from "../../_shared/health-p0-1/units";

export interface FatCategory {
  id: string;
  label: string;
  /** Inclusive lower bound, percent. */
  min: number;
  /** Exclusive upper bound, percent; null when open ended. */
  max: number | null;
  /** The range as printed by ACE, e.g. "14–17%". */
  range: string;
}

/** American Council on Exercise body fat categories. */
export const FAT_CATEGORIES: Record<Sex, FatCategory[]> = {
  male: [
    { id: "essential", label: "Essential fat", min: 0, max: 6, range: "2–5%" },
    { id: "athletes", label: "Athletes", min: 6, max: 14, range: "6–13%" },
    { id: "fitness", label: "Fitness", min: 14, max: 18, range: "14–17%" },
    { id: "average", label: "Average", min: 18, max: 25, range: "18–24%" },
    { id: "obese", label: "Obese", min: 25, max: null, range: "25% and above" },
  ],
  female: [
    { id: "essential", label: "Essential fat", min: 0, max: 14, range: "10–13%" },
    { id: "athletes", label: "Athletes", min: 14, max: 21, range: "14–20%" },
    { id: "fitness", label: "Fitness", min: 21, max: 25, range: "21–24%" },
    { id: "average", label: "Average", min: 25, max: 32, range: "25–31%" },
    { id: "obese", label: "Obese", min: 32, max: null, range: "32% and above" },
  ],
};

/** Body fat below this is under the essential range for the sex (2% men, 10% women). */
export const ESSENTIAL_MIN: Record<Sex, number> = { male: 2, female: 10 };

export function classifyBodyFat(sex: Sex, percent: number): FatCategory {
  const bands = FAT_CATEGORIES[sex];
  return bands.find((b) => percent >= b.min && (b.max === null || percent < b.max)) ?? bands[0];
}

/**
 * US Navy circumference method (Hodgdon and Beckett), the form used in the Navy's body composition
 * program. All lengths in centimeters; the equations themselves work in inches.
 * Men use waist (at the navel) and neck; women use waist, hip and neck.
 */
export function navyBodyFat(sex: Sex, heightCm: number, neckCm: number, waistCm: number, hipCm: number | null): number {
  const height = cmToIn(heightCm);
  const neck = cmToIn(neckCm);
  const waist = cmToIn(waistCm);
  if (sex === "male") return 86.01 * Math.log10(waist - neck) - 70.041 * Math.log10(height) + 36.76;
  const hip = cmToIn(hipCm ?? 0);
  return 163.205 * Math.log10(waist + hip - neck) - 97.684 * Math.log10(height) - 78.387;
}

/** Deurenberg (1991) adult equation: 1.20 × BMI + 0.23 × age − 10.8 × (1 for men, 0 for women) − 5.4. */
export function deurenbergBodyFat(bmi: number, ageYears: number, sex: Sex): number {
  return 1.2 * bmi + 0.23 * ageYears - 10.8 * (sex === "male" ? 1 : 0) - 5.4;
}

export interface BodyFatInput {
  sex: Sex;
  heightCm: number;
  neckCm: number;
  waistCm: number;
  /** Required for women, ignored for men. */
  hipCm: number | null;
  /** Optional: adds fat mass, lean mass and the BMI-based cross-check. */
  weightKg: number | null;
  /** Optional: used with weight for the BMI-based cross-check. */
  ageYears: number | null;
}

export interface BodyFatResult {
  percent: number;
  category: FatCategory;
  belowEssential: boolean;
  fatMassKg: number | null;
  leanMassKg: number | null;
  bmi: number | null;
  /** Deurenberg estimate, when weight and age were given. */
  bmiEstimate: number | null;
}

/** Returns a plain-language problem with the inputs, or null when they are usable. */
export function checkBodyFatInput(i: BodyFatInput): string | null {
  if (!(i.heightCm >= 100 && i.heightCm <= 250)) return "Height must be between 100 cm (3 ft 3 in) and 250 cm (8 ft 2 in).";
  if (!(i.neckCm >= 20 && i.neckCm <= 80)) return "Neck circumference should be between 20 cm (8 in) and 80 cm (31 in).";
  if (!(i.waistCm >= 40 && i.waistCm <= 220)) return "Waist circumference should be between 40 cm (16 in) and 220 cm (87 in).";
  if (i.sex === "female") {
    if (i.hipCm === null || !(i.hipCm >= 50 && i.hipCm <= 220)) return "Hip circumference should be between 50 cm (20 in) and 220 cm (87 in).";
  }
  if (i.sex === "male" && i.waistCm <= i.neckCm) return "Your waist measurement must be larger than your neck measurement. Please re-measure both.";
  if (i.weightKg !== null && !(i.weightKg >= 25 && i.weightKg <= 500)) return "Weight must be between 25 kg (55 lb) and 500 kg (1,100 lb).";
  if (i.ageYears !== null && !(i.ageYears >= 15 && i.ageYears <= 100)) return "Age should be between 15 and 100 years.";
  const p = navyBodyFat(i.sex, i.heightCm, i.neckCm, i.waistCm, i.hipCm);
  if (!Number.isFinite(p) || p <= 0 || p >= 75) return "These measurements give an unrealistic body fat percentage. Check that every measurement uses the same unit and measure again.";
  return null;
}

export function calculateBodyFat(i: BodyFatInput): BodyFatResult {
  const percent = navyBodyFat(i.sex, i.heightCm, i.neckCm, i.waistCm, i.hipCm);
  const fatMassKg = i.weightKg === null ? null : (i.weightKg * percent) / 100;
  const bmi = i.weightKg === null ? null : bmiOf(i.weightKg, i.heightCm);
  return {
    percent,
    category: classifyBodyFat(i.sex, percent),
    belowEssential: percent < ESSENTIAL_MIN[i.sex],
    fatMassKg,
    leanMassKg: i.weightKg === null || fatMassKg === null ? null : i.weightKg - fatMassKg,
    bmi,
    bmiEstimate: bmi !== null && i.ageYears !== null ? deurenbergBodyFat(bmi, i.ageYears, i.sex) : null,
  };
}
