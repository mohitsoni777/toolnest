/**
 * Body Mass Index: BMI = weight (kg) / height (m)^2, the formula Adolphe Quetelet described in the 1830s.
 * Category limits follow the WHO adult classification and the WHO/IASO/IOTF Asia-Pacific classification.
 */
import type { BodyMeasures } from "@/features/calculator/_shared/calculator-p0-1/body";

export type BmiScale = "who" | "asia";

export type BandTone = "sky" | "blue" | "emerald" | "amber" | "orange" | "red" | "rose";

export interface BmiBand {
  label: string;
  /** Inclusive lower limit of the band. */
  min: number;
  /** Exclusive upper limit, or Infinity for the last band. */
  max: number;
  tone: BandTone;
}

export interface BmiScaleInfo {
  name: string;
  /** Where the limits come from. */
  source: string;
  bands: BmiBand[];
  /** The BMI range treated as healthy for the "healthy weight" calculation. */
  healthy: { min: number; max: number };
}

export const SCALES: Record<BmiScale, BmiScaleInfo> = {
  who: {
    name: "WHO adult classification",
    source: "WHO, Obesity: preventing and managing the global epidemic (Technical Report Series 894, 2000) and the WHO Global Database on Body Mass Index",
    bands: [
      { label: "Severe thinness", min: 0, max: 16, tone: "blue" },
      { label: "Moderate thinness", min: 16, max: 17, tone: "sky" },
      { label: "Mild thinness", min: 17, max: 18.5, tone: "sky" },
      { label: "Normal weight", min: 18.5, max: 25, tone: "emerald" },
      { label: "Overweight (pre-obese)", min: 25, max: 30, tone: "amber" },
      { label: "Obese class I", min: 30, max: 35, tone: "orange" },
      { label: "Obese class II", min: 35, max: 40, tone: "red" },
      { label: "Obese class III", min: 40, max: Infinity, tone: "rose" },
    ],
    healthy: { min: 18.5, max: 24.9 },
  },
  asia: {
    name: "Asia-Pacific classification",
    source: "WHO Western Pacific Region, IASO and IOTF, The Asia-Pacific perspective: redefining obesity and its treatment (2000)",
    bands: [
      { label: "Underweight", min: 0, max: 18.5, tone: "sky" },
      { label: "Normal weight", min: 18.5, max: 23, tone: "emerald" },
      { label: "Overweight (at risk)", min: 23, max: 25, tone: "amber" },
      { label: "Obese class I", min: 25, max: 30, tone: "orange" },
      { label: "Obese class II", min: 30, max: Infinity, tone: "red" },
    ],
    healthy: { min: 18.5, max: 22.9 },
  },
};

/** BMI from weight in kilograms and height in centimeters. */
export function bmi(weightKg: number, heightCm: number): number {
  // kg / (cm / 100)^2, rearranged so whole-number inputs stay exact: 81 kg at 180 cm is exactly 25, not 24.999999999999996.
  return (weightKg * 10000) / (heightCm * heightCm);
}

export function classify(value: number, scale: BmiScale): BmiBand {
  const { bands } = SCALES[scale];
  return bands.find((b) => value >= b.min && value < b.max) ?? bands[bands.length - 1];
}

/**
 * BMI as text: one decimal place, or two when rounding to one place would push the number across a
 * category limit (24.96 shown as 25.0 would look like "overweight" next to a "normal" label).
 */
export function displayBmi(value: number, scale: BmiScale): string {
  const one = Math.round(value * 10) / 10;
  return classify(one, scale) === classify(value, scale) ? one.toFixed(1) : (Math.floor(value * 100) / 100).toFixed(2);
}

/** "18.5–24.9", "under 16", "40 or more". */
export function rangeLabel(band: BmiBand): string {
  if (band.max === Infinity) return `${band.min} or more`;
  if (band.min === 0) return `under ${band.max}`;
  return `${band.min.toFixed(1)}–${(Math.round((band.max - 0.1) * 10) / 10).toFixed(1)}`;
}

export interface BandWeights {
  band: BmiBand;
  /** "below" bands have only an upper weight, "above" bands only a lower weight. */
  kind: "below" | "between" | "above";
  /** Weight limits in kilograms for this person's height, matching the BMI range shown for the band. */
  lowKg: number | null;
  highKg: number | null;
}

export interface BmiResult {
  /** Exact BMI, not rounded. */
  value: number;
  /** BMI as shown to the reader. */
  text: string;
  band: BmiBand;
  /** The weight range, in kilograms, that gives a BMI inside the healthy range at this height. */
  healthyKg: { min: number; max: number };
  /** Kilograms to gain (positive) or lose (negative) to reach the healthy range; 0 inside it. */
  changeKg: number;
  bands: BandWeights[];
}

/** BMI, category and healthy weight range for a person's height and weight. */
export function computeBmi(m: BodyMeasures, scale: BmiScale): BmiResult {
  const value = bmi(m.weightKg, m.heightCm);
  const h2 = (m.heightCm * m.heightCm) / 10000;
  const info = SCALES[scale];
  const healthyKg = { min: info.healthy.min * h2, max: info.healthy.max * h2 };
  const changeKg = m.weightKg < healthyKg.min ? healthyKg.min - m.weightKg : m.weightKg > healthyKg.max ? healthyKg.max - m.weightKg : 0;
  const bands: BandWeights[] = info.bands.map((band) => {
    if (band.min === 0) return { band, kind: "below", lowKg: null, highKg: band.max * h2 };
    if (band.max === Infinity) return { band, kind: "above", lowKg: band.min * h2, highKg: null };
    return { band, kind: "between", lowKg: band.min * h2, highKg: (band.max - 0.1) * h2 };
  });
  return {
    value,
    text: displayBmi(value, scale),
    band: classify(value, scale),
    healthyKg,
    changeKg,
    bands,
  };
}
