import { mlToFlOz } from "../../_shared/health-p0-1/units";

export { mlToFlOz };

/** Baseline fluid need: the middle of the common 30-35 mL per kg a day guideline. */
export const ML_PER_KG = 33;
/** Extra fluid for exercise: about half a liter per hour (400-600 mL is the usual advice). */
export const ML_PER_EXERCISE_HOUR = 500;
/** Typical exercise minutes per day for [sedentary, light, moderate, very active, extra active]. */
export const ACTIVITY_MINUTES = [0, 20, 40, 60, 90];

export type Climate = "temperate" | "hot" | "veryhot";
export type Situation = "none" | "pregnant" | "breastfeeding";

export const CLIMATE_FACTOR: Record<Climate, number> = { temperate: 1, hot: 1.1, veryhot: 1.2 };
/** Practical allowance in mL on top of the baseline. */
export const SITUATION_ML: Record<Situation, number> = { none: 0, pregnant: 300, breastfeeding: 700 };

export interface WaterInput {
  weightKg: number;
  /** Index 0-4 into the shared activity levels. */
  activity: number;
  /** Minutes of exercise per day; null uses the typical amount for the activity level. */
  exerciseMinutes: number | null;
  climate: Climate;
  situation: Situation;
}

export interface WaterResult {
  baseMl: number;
  exerciseMl: number;
  climateMl: number;
  situationMl: number;
  minutes: number;
  /** Unrounded total in mL. */
  rawMl: number;
  /** Total rounded to the nearest 50 mL. */
  totalMl: number;
  /** Average per waking hour, assuming 16 waking hours. */
  perHourMl: number;
}

/** Returns a plain-language problem with the inputs, or null when they are usable. */
export function checkWaterInput(i: WaterInput): string | null {
  if (!(i.weightKg >= 20 && i.weightKg <= 300)) return "Weight must be between 20 kg (44 lb) and 300 kg (660 lb).";
  if (i.exerciseMinutes !== null && !(i.exerciseMinutes >= 0 && i.exerciseMinutes <= 600)) return "Exercise minutes should be between 0 and 600 a day.";
  return null;
}

export function calculateWater(i: WaterInput): WaterResult {
  const minutes = i.exerciseMinutes ?? ACTIVITY_MINUTES[Math.min(ACTIVITY_MINUTES.length - 1, Math.max(0, Math.round(i.activity)))];
  const baseMl = i.weightKg * ML_PER_KG;
  const exerciseMl = (minutes / 60) * ML_PER_EXERCISE_HOUR;
  const climateMl = (baseMl + exerciseMl) * (CLIMATE_FACTOR[i.climate] - 1);
  const situationMl = SITUATION_ML[i.situation];
  const rawMl = baseMl + exerciseMl + climateMl + situationMl;
  const totalMl = Math.round(rawMl / 50) * 50;
  return { baseMl, exerciseMl, climateMl, situationMl, minutes, rawMl, totalMl, perHourMl: totalMl / 16 };
}

export const mlToLiters = (ml: number): number => ml / 1000;

/** How the day's water could be spread out: [label, share of the total]. */
export const SCHEDULE: [string, number][] = [
  ["On waking", 0.15],
  ["Mid-morning", 0.15],
  ["With lunch", 0.2],
  ["Afternoon", 0.2],
  ["With dinner", 0.2],
  ["Evening", 0.1],
];
