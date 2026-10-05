/** Brightness curves for the brightness adjuster, as 256-entry lookup tables. No DOM access. */
import { makeLut } from "@/features/image/_shared/image-p0-1/filters";

export type BrightnessMode = "natural" | "linear" | "shift";

const clamp = (v: number) => Math.max(-100, Math.min(100, Number.isFinite(v) ? v : 0));

/**
 * Lookup table for a brightness amount from −100 to +100.
 * - natural: a gamma curve that lifts or darkens midtones while pure black and white stay put
 * - linear: multiplies every value, like CSS brightness() (bright areas clip first)
 * - shift: adds the same amount to every value (blacks turn gray when brightening)
 */
export function brightnessLut(amount: number, mode: BrightnessMode): Uint8ClampedArray {
  const a = clamp(amount);
  if (mode === "linear") return makeLut((v) => v * (1 + a / 100));
  if (mode === "shift") return makeLut((v) => v + a * 2.55);
  const gamma = 2 ** (-a / 50);
  return makeLut((v) => 255 * (v / 255) ** gamma);
}

/** The gamma exponent used by the natural curve, for display. */
export function naturalGamma(amount: number): number {
  return 2 ** (-clamp(amount) / 50);
}
