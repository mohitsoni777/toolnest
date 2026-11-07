export type OneRmFormula = "epley" | "brzycki" | "lander" | "lombardi" | "mayhew" | "oconner" | "wathan" | "average";
export type SingleFormula = Exclude<OneRmFormula, "average">;

export interface FormulaDef {
  id: SingleFormula;
  label: string;
  /** Estimated 1RM for `reps` repetitions with `weight`. Valid for 2 or more reps. */
  calc: (weight: number, reps: number) => number;
}

export const FORMULAS: FormulaDef[] = [
  { id: "epley", label: "Epley", calc: (w, r) => w * (1 + r / 30) },
  { id: "brzycki", label: "Brzycki", calc: (w, r) => (w * 36) / (37 - r) },
  { id: "lander", label: "Lander", calc: (w, r) => (100 * w) / (101.3 - 2.67123 * r) },
  { id: "lombardi", label: "Lombardi", calc: (w, r) => w * r ** 0.1 },
  { id: "mayhew", label: "Mayhew", calc: (w, r) => (100 * w) / (52.2 + 41.9 * Math.exp(-0.055 * r)) },
  { id: "oconner", label: "O'Conner", calc: (w, r) => w * (1 + 0.025 * r) },
  { id: "wathan", label: "Wathan", calc: (w, r) => (100 * w) / (48.8 + 53.8 * Math.exp(-0.075 * r)) },
];

export const FORMULA_LABEL: Record<OneRmFormula, string> = {
  epley: "Epley",
  brzycki: "Brzycki",
  lander: "Lander",
  lombardi: "Lombardi",
  mayhew: "Mayhew",
  oconner: "O'Conner",
  wathan: "Wathan",
  average: "Average of 7 formulas",
};

export const MAX_REPS = 30;

/** Returns a plain-language problem with the inputs, or null when they are usable. */
export function checkOneRmInput(weight: number, reps: number): string | null {
  if (!(weight > 0)) return "Enter the weight you lifted, greater than zero.";
  if (!Number.isInteger(reps) || reps < 1 || reps > MAX_REPS) return `Enter the repetitions as a whole number from 1 to ${MAX_REPS}.`;
  return null;
}

/** Every formula's estimate. With a single rep the weight lifted is the one-rep max. */
export function formulaResults(weight: number, reps: number): { id: SingleFormula; label: string; value: number }[] {
  return FORMULAS.map((f) => ({ id: f.id, label: f.label, value: reps === 1 ? weight : f.calc(weight, reps) }));
}

export function estimate1rm(weight: number, reps: number, formula: OneRmFormula): number {
  const all = formulaResults(weight, reps);
  if (formula === "average") return all.reduce((s, r) => s + r.value, 0) / all.length;
  return all.find((r) => r.id === formula)?.value ?? 0;
}

/**
 * Estimated maximum repetitions at a fraction of the 1RM, from the inverse of the Epley and Brzycki
 * formulas (the chosen one, or their average for the other options). Never below 1.
 */
export function repsAtFraction(fraction: number, formula: OneRmFormula): number {
  const epley = 30 * (1 / fraction - 1);
  const brzycki = 37 - 36 * fraction;
  const reps = formula === "epley" ? epley : formula === "brzycki" ? brzycki : (epley + brzycki) / 2;
  return Math.max(1, reps);
}

export const PERCENTS = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50];

export function trainingUse(percent: number): string {
  if (percent >= 90) return "Max strength (1-4 reps)";
  if (percent >= 80) return "Strength (4-8 reps)";
  if (percent >= 70) return "Strength and muscle size (8-12 reps)";
  if (percent >= 60) return "Muscle endurance (12-18 reps)";
  return "Warm-ups and technique";
}

export interface PercentRow {
  percent: number;
  weight: number;
  reps: number;
  use: string;
}

/** Weights at each percentage of the 1RM, rounded to `step` (0 for no rounding). */
export function percentTable(oneRm: number, formula: OneRmFormula, step: number): PercentRow[] {
  return PERCENTS.map((percent) => {
    const raw = (oneRm * percent) / 100;
    return {
      percent,
      weight: step > 0 ? Math.round(raw / step) * step : raw,
      reps: Math.round(repsAtFraction(percent / 100, formula)),
      use: trainingUse(percent),
    };
  });
}

/** How hard the set was: the weight lifted as a percentage of the estimated 1RM. */
export function percentOfMax(weight: number, oneRm: number): number {
  return oneRm > 0 ? (weight / oneRm) * 100 : 0;
}
