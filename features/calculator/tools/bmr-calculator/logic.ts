/**
 * Basal metabolic rate (BMR): the energy the body uses at rest, in kilocalories per day.
 *
 * Sources for the equations:
 *  - Mifflin MD, St Jeor ST, et al. A new predictive equation for resting energy expenditure in healthy
 *    individuals. Am J Clin Nutr 1990;51(2):241-247.
 *  - Roza AM, Shizgal HM. The Harris Benedict equation reevaluated: resting energy requirements and the
 *    body cell mass. Am J Clin Nutr 1984;40(1):168-182 (the "revised" Harris-Benedict equation).
 *  - Harris JA, Benedict FG. A Biometric Study of Basal Metabolism in Man. Carnegie Institution of
 *    Washington, 1919 (the "original" Harris-Benedict equation).
 */

export type Sex = "male" | "female";
export type BmrFormula = "mifflin" | "harris-revised" | "harris-original";

interface Coefficients {
  base: number;
  weight: number;
  height: number;
  age: number;
}

export interface FormulaInfo {
  name: string;
  shortName: string;
  citation: string;
  coefficients: Record<Sex, Coefficients>;
  /** Mifflin-St Jeor is written with the constant last; Harris-Benedict with it first. */
  constantFirst: boolean;
}

export const FORMULAS: Record<BmrFormula, FormulaInfo> = {
  mifflin: {
    name: "Mifflin-St Jeor (1990), recommended",
    shortName: "Mifflin-St Jeor",
    citation: "Mifflin et al., Am J Clin Nutr 1990",
    constantFirst: false,
    coefficients: {
      male: { base: 5, weight: 10, height: 6.25, age: 5 },
      female: { base: -161, weight: 10, height: 6.25, age: 5 },
    },
  },
  "harris-revised": {
    name: "Revised Harris-Benedict (Roza & Shizgal, 1984)",
    shortName: "Revised Harris-Benedict",
    citation: "Roza & Shizgal, Am J Clin Nutr 1984",
    constantFirst: true,
    coefficients: {
      male: { base: 88.362, weight: 13.397, height: 4.799, age: 5.677 },
      female: { base: 447.593, weight: 9.247, height: 3.098, age: 4.33 },
    },
  },
  "harris-original": {
    name: "Original Harris-Benedict (1919)",
    shortName: "Original Harris-Benedict",
    citation: "Harris & Benedict, 1919",
    constantFirst: true,
    coefficients: {
      male: { base: 66.473, weight: 13.7516, height: 5.0033, age: 6.755 },
      female: { base: 655.0955, weight: 9.5634, height: 1.8496, age: 4.6756 },
    },
  },
};

/** Thermochemical calorie: 1 kcal = 4.184 kJ. */
export const KJ_PER_KCAL = 4.184;

export interface ActivityLevel {
  key: string;
  label: string;
  /** Multiplier applied to BMR to estimate daily energy use. */
  factor: number;
}

/** The commonly used activity factors for turning BMR into daily calories. */
export const ACTIVITY_LEVELS: ActivityLevel[] = [
  { key: "sedentary", label: "Sedentary: little or no exercise", factor: 1.2 },
  { key: "light", label: "Lightly active: exercise 1 to 3 days a week", factor: 1.375 },
  { key: "moderate", label: "Moderately active: exercise 3 to 5 days a week", factor: 1.55 },
  { key: "very", label: "Very active: hard exercise 6 to 7 days a week", factor: 1.725 },
  { key: "extra", label: "Extra active: very hard exercise or a physical job", factor: 1.9 },
];

/** BMR in kcal/day. Weight in kilograms, height in centimeters, age in years. */
export function bmr(formula: BmrFormula, sex: Sex, weightKg: number, heightCm: number, ageYears: number): number {
  const c = FORMULAS[formula].coefficients[sex];
  return c.base + c.weight * weightKg + c.height * heightCm - c.age * ageYears;
}

export const dailyCalories = (bmrKcal: number, factor: number): number => bmrKcal * factor;

const num = (n: number): string => String(Math.round(n * 10000) / 10000);

/** The equation with the person's numbers filled in, followed by the result. */
export function formulaSteps(formula: BmrFormula, sex: Sex, weightKg: number, heightCm: number, ageYears: number): string[] {
  const info = FORMULAS[formula];
  const c = info.coefficients[sex];
  const body = `${num(c.weight)} × ${num(weightKg)} + ${num(c.height)} × ${num(heightCm)} − ${num(c.age)} × ${num(ageYears)}`;
  const constant = c.base < 0 ? ` − ${num(-c.base)}` : ` + ${num(c.base)}`;
  const general = info.constantFirst ? `${num(c.base)} + ${body}` : `${body}${constant}`;
  const result = bmr(formula, sex, weightKg, heightCm, ageYears);
  return [
    `${info.shortName}, ${sex === "male" ? "men" : "women"}: BMR = ${info.constantFirst ? `${num(c.base)} + ${num(c.weight)} × weight + ${num(c.height)} × height − ${num(c.age)} × age` : `${num(c.weight)} × weight + ${num(c.height)} × height − ${num(c.age)} × age${constant}`}`,
    `With weight in kg, height in cm and age in years: ${general} = ${num(result)}`,
  ];
}
