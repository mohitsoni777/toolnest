/** Contrast curves for the contrast adjuster, as 256-entry lookup tables. No DOM access. */
import { makeLut, percentile } from "@/features/image/_shared/image-p0-1/filters";

const clampAmount = (v: number) => Math.max(-100, Math.min(100, Number.isFinite(v) ? v : 0));

/** out = (v − pivot) × (1 + amount/100) + pivot. +100 doubles contrast, −100 flattens to the pivot. */
export function contrastLut(amount: number, pivot = 127.5): Uint8ClampedArray {
  const k = 1 + clampAmount(amount) / 100;
  return makeLut((v) => (v - pivot) * k + pivot);
}

/** Map lo → 0 and hi → 255 linearly (levels stretch). Identity when the range is empty. */
export function levelsLut(lo: number, hi: number): Uint8ClampedArray {
  if (!(hi > lo)) return makeLut((v) => v);
  return makeLut((v) => ((v - lo) * 255) / (hi - lo));
}

/** Darkest and brightest tones after ignoring `clip` (a fraction, e.g. 0.005 = 0.5%) of pixels at each end. */
export function autoLevelsRange(hist: ArrayLike<number>, clip = 0.005): { lo: number; hi: number } {
  return { lo: percentile(hist, clip), hi: percentile(hist, 1 - clip) };
}

/** Apply `first`, then `second`. */
export function composeLuts(first: ArrayLike<number>, second: ArrayLike<number>): Uint8ClampedArray {
  return makeLut((v) => second[first[v]]);
}

/** Average tone of a histogram after mapping it through a lookup table. */
export function mappedMean(hist: ArrayLike<number>, lut: ArrayLike<number>): number {
  let n = 0;
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    n += hist[i];
    sum += lut[i] * hist[i];
  }
  return n ? sum / n : 127.5;
}
