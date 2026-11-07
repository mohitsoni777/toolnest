import { proteinRate, type ProteinGoal, type ProteinRate } from "../../_shared/health-p0-1/formulas";
import { KG_PER_LB } from "../../_shared/health-p0-1/units";

export const GOALS: { id: ProteinGoal; label: string; short: string }[] = [
  { id: "maintain", label: "Maintain weight and health", short: "Maintain" },
  { id: "lose", label: "Lose fat and keep muscle", short: "Lose fat" },
  { id: "build", label: "Build muscle", short: "Build muscle" },
  { id: "endurance", label: "Endurance training", short: "Endurance" },
];

/** Protein RDA for healthy adults, grams per kilogram per day. */
export const RDA_PER_KG = 0.8;

export interface ProteinInput {
  weightKg: number;
  /** 0 (sedentary) to 4 (extra active), the index into the shared activity levels. */
  activity: number;
  goal: ProteinGoal;
  olderAdult: boolean;
  meals: number;
  dailyKcal: number | null;
}

export interface ProteinResult {
  rate: ProteinRate;
  grams: number;
  low: number;
  high: number;
  perMeal: number;
  perLb: number;
  proteinKcal: number;
  /** Protein as a share of daily calories (0-100), when calories were given. */
  kcalShare: number | null;
  rdaGrams: number;
  byGoal: { goal: ProteinGoal; short: string; grams: number }[];
  byActivity: { activity: number; perKg: number; grams: number }[];
}

/** Returns a plain-language problem with the inputs, or null when they are usable. */
export function checkProteinInput(i: ProteinInput): string | null {
  if (!(i.weightKg >= 30 && i.weightKg <= 300)) return "Weight must be between 30 kg (66 lb) and 300 kg (660 lb).";
  if (!Number.isInteger(i.meals) || i.meals < 1 || i.meals > 8) return "Meals per day should be a whole number from 1 to 8.";
  if (i.dailyKcal !== null && !(i.dailyKcal >= 800 && i.dailyKcal <= 8000)) return "Daily calories should be between 800 and 8,000 kcal.";
  return null;
}

export function calculateProtein(i: ProteinInput): ProteinResult {
  const rate = proteinRate(i.goal, i.activity, i.olderAdult);
  const grams = Math.round(rate.perKg * i.weightKg);
  const proteinKcal = grams * 4;
  return {
    rate,
    grams,
    low: Math.round(rate.lowPerKg * i.weightKg),
    high: Math.round(rate.highPerKg * i.weightKg),
    perMeal: Math.round(grams / i.meals),
    perLb: rate.perKg * KG_PER_LB,
    proteinKcal,
    kcalShare: i.dailyKcal === null ? null : (proteinKcal / i.dailyKcal) * 100,
    rdaGrams: Math.round(RDA_PER_KG * i.weightKg),
    byGoal: GOALS.map((g) => ({ goal: g.id, short: g.short, grams: Math.round(proteinRate(g.id, i.activity, i.olderAdult).perKg * i.weightKg) })),
    byActivity: [0, 1, 2, 3, 4].map((a) => {
      const perKg = proteinRate(i.goal, a, i.olderAdult).perKg;
      return { activity: a, perKg, grams: Math.round(perKg * i.weightKg) };
    }),
  };
}
