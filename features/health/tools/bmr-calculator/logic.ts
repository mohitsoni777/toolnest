import {
  ACTIVITY_LEVELS,
  BMR_FORMULA_LABELS,
  estimateBmr,
  leanMassKg,
  needsBodyFat,
  tdee,
  type ActivityLevel,
  type BmrFormula,
  type Sex,
} from "../../_shared/health-p0-1/formulas";

export { needsBodyFat, type BmrFormula };
export const FORMULA_LABELS = BMR_FORMULA_LABELS;

export const FORMULA_ORDER: BmrFormula[] = ["mifflin", "harris", "katch", "cunningham"];

/** kilojoules in one kilocalorie. */
export const KJ_PER_KCAL = 4.184;

export interface BmrInput {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
  /** Needed only for the Katch–McArdle and Cunningham formulas. */
  bodyFatPct: number | null;
  formula: BmrFormula;
}

export interface FormulaResult {
  formula: BmrFormula;
  label: string;
  /** null when the formula needs a body fat percentage that was not entered. */
  bmr: number | null;
}

export interface BmrResult {
  bmr: number;
  formula: BmrFormula;
  perHour: number;
  kilojoules: number;
  all: FormulaResult[];
  byActivity: { level: ActivityLevel; calories: number }[];
  leanMassKg: number | null;
  isMinor: boolean;
}

/** Returns a plain-language problem with the inputs, or null when they are usable. */
export function checkBmrInput(i: BmrInput): string | null {
  if (!(i.ageYears >= 10 && i.ageYears <= 100)) return "Enter an age between 10 and 100 years.";
  if (!(i.heightCm >= 100 && i.heightCm <= 250)) return "Height must be between 100 cm (3 ft 3 in) and 250 cm (8 ft 2 in).";
  if (!(i.weightKg >= 25 && i.weightKg <= 500)) return "Weight must be between 25 kg (55 lb) and 500 kg (1,100 lb).";
  if (i.bodyFatPct !== null && !(i.bodyFatPct >= 3 && i.bodyFatPct <= 70)) return "Body fat should be between 3% and 70%.";
  if (needsBodyFat(i.formula) && i.bodyFatPct === null) return `The ${FORMULA_LABELS[i.formula]} formula needs your body fat percentage. Enter it above or choose Mifflin–St Jeor.`;
  return null;
}

export const bmrByFormula = estimateBmr;

export function calculateBmr(i: BmrInput): BmrResult {
  const bmr = bmrByFormula(i.formula, i) ?? 0;
  return {
    bmr,
    formula: i.formula,
    perHour: bmr / 24,
    kilojoules: bmr * KJ_PER_KCAL,
    all: FORMULA_ORDER.map((f) => ({ formula: f, label: FORMULA_LABELS[f], bmr: bmrByFormula(f, i) })),
    byActivity: ACTIVITY_LEVELS.map((level) => ({ level, calories: tdee(bmr, level.factor) })),
    leanMassKg: i.bodyFatPct === null ? null : leanMassKg(i.weightKg, i.bodyFatPct),
    isMinor: i.ageYears < 18,
  };
}
