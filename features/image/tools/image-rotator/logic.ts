/** Pure rotation geometry for the image rotator. No DOM access. */

export type Fit = "expand" | "crop" | "keep";

/** Angle in (−180, 180], rounded to 0.01°. */
export function normalizeAngle(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let a = ((deg % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return Math.round(a * 100) / 100;
}

export function isQuarterTurn(deg: number): boolean {
  return Math.abs(normalizeAngle(deg) % 90) < 1e-9;
}

/** True when the picture ends up closer to portrait-for-landscape (near ±90°). */
export function isSideways(deg: number): boolean {
  const a = Math.abs(normalizeAngle(deg));
  return a > 45 && a < 135;
}

const trig = (deg: number) => {
  const r = (normalizeAngle(deg) * Math.PI) / 180;
  return { c: Math.abs(Math.cos(r)), s: Math.abs(Math.sin(r)) };
};

/** Bounding box of a w×h image rotated by `deg`: exact for quarter turns, rounded up otherwise (ignoring overshoots under 0.05 px). */
export function rotatedBox(w: number, h: number, deg: number): { width: number; height: number } {
  if (isQuarterTurn(deg)) return isSideways(deg) ? { width: h, height: w } : { width: w, height: h };
  const { c, s } = trig(deg);
  return { width: Math.ceil(w * c + h * s - 0.05), height: Math.ceil(w * s + h * c - 0.05) };
}

/**
 * Scale of the largest rectangle with the picture's proportions (turned when sideways) that fits
 * entirely inside the rotated image, so no empty corners show.
 */
export function cropScale(w: number, h: number, deg: number): number {
  const { c, s } = trig(deg);
  const W = isSideways(deg) ? h : w;
  const H = isSideways(deg) ? w : h;
  return Math.min(w / (W * c + H * s), h / (W * s + H * c));
}

/** Output canvas size for each canvas mode. */
export function outputDims(w: number, h: number, deg: number, fit: Fit): { width: number; height: number } {
  if (fit === "keep") return { width: w, height: h };
  if (fit === "expand" || isQuarterTurn(deg)) return rotatedBox(w, h, deg);
  const k = cropScale(w, h, deg);
  const W = isSideways(deg) ? h : w;
  const H = isSideways(deg) ? w : h;
  return { width: Math.max(1, Math.floor(W * k)), height: Math.max(1, Math.floor(H * k)) };
}
