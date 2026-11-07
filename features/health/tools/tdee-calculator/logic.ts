import {
  ACTIVITY_LEVELS,
  BMR_FORMULA_LABELS,
  activityById,
  estimateBmr,
  kcalPerDayForWeeklyChange,
  minDailyCalories,
  needsBodyFat,
  tdee,
  type ActivityId,
  type ActivityLevel,
  type BmrFormula,
  type Sex,
} from "../../_shared/health-p0-1/formulas";
import { lbToKg, type UnitSystem } from "../../_shared/health-p0-1/units";

export interface TdeeInput {
  /** "calc" estimates BMR from body stats, "known" uses the BMR the person typed in. */
  source: "calc" | "known";
  knownBmr: number | null;
  sex: Sex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
  bodyFatPct: number | null;
  formula: BmrFormula;
  activity: ActivityId;
  system: UnitSystem;
}

export interface GoalRow {
  label: string;
  /** Signed weekly change in kg (negative = loss). */
  kgPerWeek: number;
  calories: number;
  /** Calories minus maintenance. */
  difference: number;
  belowFloor: boolean;
}

export interface TdeeResult {
  bmr: number;
  level: ActivityLevel;
  tdee: number;
  byActivity: { level: ActivityLevel; calories: number }[];
  goals: GoalRow[];
  /** Lowest daily calories usually advised without medical supervision. */
  floor: number;
}

/** Returns a plain-language problem with the inputs, or null when they are usable. */
export function checkTdeeInput(i: TdeeInput): string | null {
  if (i.source === "known") {
    if (i.knownBmr === null || !(i.knownBmr >= 500 && i.knownBmr <= 4500)) return "Enter a BMR between 500 and 4,500 kcal per day.";
    return null;
  }
  if (!(i.ageYears >= 10 && i.ageYears <= 100)) return "Enter an age between 10 and 100 years.";
  if (!(i.heightCm >= 100 && i.heightCm <= 250)) return "Height must be between 100 cm (3 ft 3 in) and 250 cm (8 ft 2 in).";
  if (!(i.weightKg >= 25 && i.weightKg <= 500)) return "Weight must be between 25 kg (55 lb) and 500 kg (1,100 lb).";
  if (i.bodyFatPct !== null && !(i.bodyFatPct >= 3 && i.bodyFatPct <= 70)) return "Body fat should be between 3% and 70%.";
  if (needsBodyFat(i.formula) && i.bodyFatPct === null) return `The ${BMR_FORMULA_LABELS[i.formula]} formula needs your body fat percentage. Enter it or choose Mifflin–St Jeor.`;
  return null;
}

interface Pace {
  label: string;
  /** Weekly amount when the person works in kilograms. */
  kg: number;
  /** Weekly amount when the person works in pounds. */
  lb: number;
}

const LOSS_PACES: Pace[] = [
  { label: "Slow loss", kg: 0.25, lb: 0.5 },
  { label: "Steady loss", kg: 0.5, lb: 1 },
  { label: "Fast loss", kg: 0.75, lb: 1.5 },
  { label: "Very fast loss", kg: 1, lb: 2 },
];
const GAIN_PACES: Pace[] = [
  { label: "Slow gain", kg: 0.25, lb: 0.5 },
  { label: "Steady gain", kg: 0.5, lb: 1 },
];

/** Goal rows: maintenance plus loss and gain paces of 0.25-1 kg (or 0.5-2 lb) per week. */
export function goalRows(maintenance: number, system: UnitSystem, floor: number): GoalRow[] {
  const unit = system === "imperial" ? "lb" : "kg";
  const row = (p: Pace, sign: 1 | -1): GoalRow => {
    const amount = system === "imperial" ? p.lb : p.kg;
    const kgPerWeek = sign * (system === "imperial" ? lbToKg(p.lb) : p.kg);
    const difference = sign * kcalPerDayForWeeklyChange(Math.abs(kgPerWeek));
    const calories = maintenance + difference;
    return { label: `${p.label} (${amount} ${unit}/week)`, kgPerWeek, calories, difference, belowFloor: calories < floor };
  };
  return [
    ...LOSS_PACES.slice()
      .reverse()
      .map((p) => row(p, -1)),
    { label: "Maintain weight", kgPerWeek: 0, calories: maintenance, difference: 0, belowFloor: maintenance < floor },
    ...GAIN_PACES.map((p) => row(p, 1)),
  ];
}

export function calculateTdee(i: TdeeInput): TdeeResult {
  const bmr =
    i.source === "known"
      ? (i.knownBmr ?? 0)
      : (estimateBmr(i.formula, { sex: i.sex, weightKg: i.weightKg, heightCm: i.heightCm, ageYears: i.ageYears, bodyFatPct: i.bodyFatPct }) ?? 0);
  const level = activityById(i.activity);
  const total = tdee(bmr, level.factor);
  // Without a gender (known-BMR mode) use the lower of the two commonly cited minimums.
  const floor = i.source === "known" ? minDailyCalories("female") : minDailyCalories(i.sex);
  return {
    bmr,
    level,
    tdee: total,
    byActivity: ACTIVITY_LEVELS.map((l) => ({ level: l, calories: tdee(bmr, l.factor) })),
    goals: goalRows(total, i.system, floor),
    floor,
  };
}
