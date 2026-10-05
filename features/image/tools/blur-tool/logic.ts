/** Blur settings for the blur tool, on top of the shared pixel filters. No DOM access. */
import { boxBlur, gaussianBlur, type Pixels } from "@/features/image/_shared/image-p0-1/filters";

export type BlurKind = "gaussian" | "box";

export const MAX_RADIUS = 100;

/** Radius to use on a copy that is `scale` times the original size (the preview), never negative. */
export function scaledRadius(radius: number, scale: number): number {
  if (!Number.isFinite(radius) || !Number.isFinite(scale)) return 0;
  return Math.max(0, Math.min(MAX_RADIUS, radius)) * Math.max(0, scale);
}

/**
 * Blur RGBA pixels in place. Gaussian uses the radius as the standard deviation (like CSS blur());
 * box averages a (2r+1)-pixel square. Edges repeat the border pixels so they don't darken.
 */
export function applyBlur(px: Pixels, w: number, h: number, kind: BlurKind, radius: number): void {
  if (!(radius > 0)) return;
  if (kind === "box") boxBlur(px, w, h, Math.round(radius));
  else gaussianBlur(px, w, h, radius);
}

/** Standard deviation of a box blur of radius r, to compare it with a Gaussian. */
export function boxSigma(r: number): number {
  const n = 2 * Math.round(r) + 1;
  return Math.sqrt((n * n - 1) / 12);
}
