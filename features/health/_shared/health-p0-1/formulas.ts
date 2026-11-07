/**
 * Health formulas shared by several tools in batch health-p0-1.
 * Pure functions with the sources named next to each one. Nothing here is medical advice.
 */

export type Sex = "male" | "female";

/* ───────────────────────── BMI ───────────────────────── */

/** Body Mass Index = weight (kg) ÷ height (m)². */
export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/** "who": WHO adult cut-offs. "asia": WHO Western Pacific / Asia-Pacific cut-offs (overweight from 23). */
export type BmiScheme = "who" | "asia";

export interface BmiBand {
  id: string;
  label: string;
  /** Inclusive lower BMI bound. */
  min: number;
  /** Exclusive upper BMI bound, null when open ended. */
  max: number | null;
  /** The range as printed in tables, e.g. "18.5–24.9". */
  range: string;
  tone: "blue" | "green" | "amber" | "red";
}

export const BMI_BANDS: Record<BmiScheme, BmiBand[]> = {
  who: [
    { id: "under", label: "Underweight", min: 0, max: 18.5, range: "below 18.5", tone: "blue" },
    { id: "normal", label: "Normal weight", min: 18.5, max: 25, range: "18.5–24.9", tone: "green" },
    { id: "over", label: "Overweight", min: 25, max: 30, range: "25.0–29.9", tone: "amber" },
    { id: "ob1", label: "Obesity class I", min: 30, max: 35, range: "30.0–34.9", tone: "red" },
    { id: "ob2", label: "Obesity class II", min: 35, max: 40, range: "35.0–39.9", tone: "red" },
    { id: "ob3", label: "Obesity class III", min: 40, max: null, range: "40.0 and above", tone: "red" },
  ],
  asia: [
    { id: "under", label: "Underweight", min: 0, max: 18.5, range: "below 18.5", tone: "blue" },
    { id: "normal", label: "Normal weight", min: 18.5, max: 23, range: "18.5–22.9", tone: "green" },
    { id: "over", label: "Overweight (at risk)", min: 23, max: 25, range: "23.0–24.9", tone: "amber" },
    { id: "ob1", label: "Obesity class I", min: 25, max: 30, range: "25.0–29.9", tone: "red" },
    { id: "ob2", label: "Obesity class II", min: 30, max: null, range: "30.0 and above", tone: "red" },
  ],
};

export function classifyBmi(value: number, scheme: BmiScheme = "who"): BmiBand {
  const bands = BMI_BANDS[scheme];
  return bands.find((b) => value >= b.min && (b.max === null || value < b.max)) ?? bands[0];
}

/** Weight limits (kg) of a band at a given height, using the printed one-decimal BMI bounds. */
export function bandWeightRangeKg(band: BmiBand, heightCm: number): { minKg: number | null; maxKg: number | null } {
  const m2 = (heightCm / 100) ** 2;
  const printedUpper = band.max !== null ? Math.round((band.max - 0.1) * 10) / 10 : null;
  return {
    minKg: band.min > 0 ? band.min * m2 : null,
    maxKg: printedUpper !== null ? printedUpper * m2 : null,
  };
}

/** Weight range (kg) that falls in the "normal" band for a height. */
export function healthyWeightRangeKg(heightCm: number, scheme: BmiScheme = "who"): { minKg: number; maxKg: number } {
  const normal = BMI_BANDS[scheme][1];
  const r = bandWeightRangeKg(normal, heightCm);
  return { minKg: r.minKg ?? 0, maxKg: r.maxKg ?? 0 };
}

/** How far a weight is from the normal range: positive `kg` to lose or gain, 0 when already inside. */
export function distanceToHealthyRange(
  weightKg: number,
  heightCm: number,
  scheme: BmiScheme = "who",
): { direction: "lose" | "gain" | "none"; kg: number } {
  const { minKg, maxKg } = healthyWeightRangeKg(heightCm, scheme);
  const normal = BMI_BANDS[scheme][1];
  const m2 = (heightCm / 100) ** 2;
  // Anything below the normal band's exclusive upper bound is inside the range.
  const inside = weightKg >= minKg && (normal.max === null || weightKg / m2 < normal.max);
  if (inside) return { direction: "none", kg: 0 };
  return weightKg < minKg ? { direction: "gain", kg: minKg - weightKg } : { direction: "lose", kg: weightKg - maxKg };
}

/* ───────────────────────── BMR ───────────────────────── */

/** Mifflin–St Jeor (1990): 10·kg + 6.25·cm − 5·age + 5 (men) or − 161 (women). kcal/day. */
export function mifflinStJeor(sex: Sex, weightKg: number, heightCm: number, ageYears: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * ageYears + (sex === "male" ? 5 : -161);
}

/** Harris–Benedict as revised by Roza & Shizgal (1984). kcal/day. */
export function harrisBenedictRevised(sex: Sex, weightKg: number, heightCm: number, ageYears: number): number {
  return sex === "male"
    ? 88.362 + 13.397 * weightKg + 4.799 * heightCm - 5.677 * ageYears
    : 447.593 + 9.247 * weightKg + 3.098 * heightCm - 4.33 * ageYears;
}

/** Katch–McArdle: 370 + 21.6 × lean body mass (kg). kcal/day. */
export function katchMcArdle(leanMassKg: number): number {
  return 370 + 21.6 * leanMassKg;
}

/** Cunningham (1980): 500 + 22 × lean body mass (kg). kcal/day. */
export function cunningham(leanMassKg: number): number {
  return 500 + 22 * leanMassKg;
}

export function leanMassKg(weightKg: number, bodyFatPct: number): number {
  return weightKg * (1 - bodyFatPct / 100);
}

export type BmrFormula = "mifflin" | "harris" | "katch" | "cunningham";

export const BMR_FORMULA_LABELS: Record<BmrFormula, string> = {
  mifflin: "Mifflin–St Jeor",
  harris: "Revised Harris–Benedict",
  katch: "Katch–McArdle",
  cunningham: "Cunningham",
};

export interface BodyStats {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
  /** Needed only by the lean-mass formulas (Katch–McArdle, Cunningham). */
  bodyFatPct: number | null;
}

export function needsBodyFat(f: BmrFormula): boolean {
  return f === "katch" || f === "cunningham";
}

/** BMR in kcal/day by the chosen formula, or null when it needs a body fat percentage that is missing. */
export function estimateBmr(f: BmrFormula, s: BodyStats): number | null {
  switch (f) {
    case "mifflin":
      return mifflinStJeor(s.sex, s.weightKg, s.heightCm, s.ageYears);
    case "harris":
      return harrisBenedictRevised(s.sex, s.weightKg, s.heightCm, s.ageYears);
    case "katch":
    case "cunningham": {
      if (s.bodyFatPct === null) return null;
      const lbm = leanMassKg(s.weightKg, s.bodyFatPct);
      return f === "katch" ? katchMcArdle(lbm) : cunningham(lbm);
    }
  }
}

/* ───────────────────── Activity and TDEE ───────────────────── */

export type ActivityId = "sedentary" | "light" | "moderate" | "active" | "extra";

export interface ActivityLevel {
  id: ActivityId;
  label: string;
  /** Multiplier applied to BMR to estimate total daily energy expenditure. */
  factor: number;
  hint: string;
}

export const ACTIVITY_LEVELS: ActivityLevel[] = [
  { id: "sedentary", label: "Sedentary", factor: 1.2, hint: "Little or no exercise, desk job" },
  { id: "light", label: "Lightly active", factor: 1.375, hint: "Light exercise 1–3 days a week" },
  { id: "moderate", label: "Moderately active", factor: 1.55, hint: "Moderate exercise 3–5 days a week" },
  { id: "active", label: "Very active", factor: 1.725, hint: "Hard exercise 6–7 days a week" },
  { id: "extra", label: "Extra active", factor: 1.9, hint: "Very hard exercise, physical job or training twice a day" },
];

export function activityById(id: string): ActivityLevel {
  return ACTIVITY_LEVELS.find((a) => a.id === id) ?? ACTIVITY_LEVELS[1];
}

export function activityIndex(id: string): number {
  const i = ACTIVITY_LEVELS.findIndex((a) => a.id === id);
  return i < 0 ? 1 : i;
}

/** Total daily energy expenditure = BMR × activity multiplier. */
export function tdee(bmr: number, factor: number): number {
  return bmr * factor;
}

/* ───────────────────── Energy balance ───────────────────── */

/** Rule of thumb: about 7,700 kcal per kilogram of body weight (roughly 3,500 kcal per pound). */
export const KCAL_PER_KG = 7700;

/** Daily calorie difference needed to change weight by `kgPerWeek` (use a positive number). */
export function kcalPerDayForWeeklyChange(kgPerWeek: number): number {
  return (kgPerWeek * KCAL_PER_KG) / 7;
}

/** Weekly weight change in kg for a steady daily calorie difference. */
export function weeklyChangeForDailyKcal(kcalPerDay: number): number {
  return (kcalPerDay * 7) / KCAL_PER_KG;
}

/** Commonly cited lowest daily intake without medical supervision. */
export function minDailyCalories(sex: Sex): number {
  return sex === "male" ? 1500 : 1200;
}

/** Straight-line projection: element i is the weight after i weeks (`kgPerWeek` is signed). */
export function projectWeights(startKg: number, kgPerWeek: number, weeks: number): number[] {
  const out: number[] = [];
  for (let i = 0; i <= weeks; i++) out.push(startKg + kgPerWeek * i);
  return out;
}

/* ───────────────────────── Nutrition ───────────────────────── */

export type ProteinGoal = "maintain" | "lose" | "build" | "endurance";

/** Protein targets in g per kg of body weight for [sedentary, light, moderate, active, extra]. */
const PROTEIN_G_PER_KG: Record<ProteinGoal, number[]> = {
  // RDA is 0.8 g/kg; active people are usually advised 1.2–1.6 g/kg.
  maintain: [0.8, 1.0, 1.2, 1.4, 1.6],
  // Higher intakes help keep lean mass in a calorie deficit (about 1.6–2.4 g/kg in the research).
  lose: [1.2, 1.4, 1.6, 1.9, 2.2],
  // Gains level off around 1.6 g/kg; the upper end of the research range is about 2.2 g/kg.
  build: [1.4, 1.6, 1.8, 2.0, 2.2],
  // Sport nutrition position stands give about 1.2–2.0 g/kg for endurance athletes.
  endurance: [1.0, 1.2, 1.4, 1.6, 1.8],
};

export interface ProteinRate {
  /** Recommended grams per kilogram per day. */
  perKg: number;
  lowPerKg: number;
  highPerKg: number;
}

export function proteinRate(goal: ProteinGoal, activity: number, olderAdult = false): ProteinRate {
  const table = PROTEIN_G_PER_KG[goal];
  const base = table[Math.min(table.length - 1, Math.max(0, Math.round(activity)))];
  const perKg = olderAdult ? Math.max(base, 1.2) : base;
  const lowPerKg = Math.max(olderAdult ? 1.0 : 0.8, Math.round((perKg - 0.2) * 100) / 100);
  const highPerKg = Math.round((perKg + 0.2) * 100) / 100;
  return { perKg, lowPerKg, highPerKg };
}

export interface MacroSplit {
  proteinG: number;
  fatG: number;
  carbsG: number;
}

/**
 * Splits `kcal` into grams: protein is fixed, fat takes `fatShare` of calories (0–1),
 * carbohydrate gets what is left. Uses 4 kcal/g protein and carbs, 9 kcal/g fat.
 */
export function macroSplit(kcal: number, proteinG: number, fatShare: number): MacroSplit {
  const fatG = (kcal * fatShare) / 9;
  const carbsG = Math.max(0, (kcal - proteinG * 4 - fatG * 9) / 4);
  return { proteinG, fatG, carbsG };
}
