/** Sharpening pipeline for the sharpen tool, built on the shared pixel filters. No DOM access. */
import { sharpen3x3, unsharpMask, type Pixels } from "@/features/image/_shared/image-p0-1/filters";

export type SharpenMethod = "usm" | "kernel";

export interface SharpenSettings {
  method: SharpenMethod;
  /** Strength in percent (0–300). */
  amount: number;
  /** Unsharp-mask radius in pixels of the original image. */
  radius: number;
  /** Minimum difference (0–255) before a pixel is sharpened. */
  threshold: number;
  /** Local-contrast boost in percent (0–100). */
  detail: number;
}

/** Radius of the wide local-contrast pass: 1% of the image's longer side, at least 4 px. */
export function detailRadius(fullWidth: number, fullHeight: number): number {
  return Math.max(4, 0.01 * Math.max(fullWidth, fullHeight));
}

/**
 * Sharpen RGBA pixels in place. `scale` is the size of these pixels relative to the original
 * (smaller for the preview) so radii match what the full-size export will do.
 */
export function sharpenPixels(px: Pixels, w: number, h: number, s: SharpenSettings, scale: number, fullWidth: number, fullHeight: number): void {
  const k = Math.max(0, scale);
  if (s.detail > 0) unsharpMask(px, w, h, (Math.min(100, s.detail) / 100) * 0.8, detailRadius(fullWidth, fullHeight) * k, 0);
  const amount = Math.min(300, Math.max(0, s.amount)) / 100;
  if (amount <= 0) return;
  if (s.method === "kernel") sharpen3x3(px, w, h, amount);
  else unsharpMask(px, w, h, amount, Math.max(0.3, s.radius * k), Math.max(0, Math.min(255, s.threshold)));
}

/** The 3×3 kernel used for a given amount, for display: [0 −a 0; −a 1+4a −a; 0 −a 0]. */
export function kernelFor(amountPct: number): number[][] {
  const a = Math.round((Math.max(0, amountPct) / 100) * 100) / 100;
  const c = Math.round((1 + 4 * a) * 100) / 100;
  return [
    [0, -a, 0],
    [-a, c, -a],
    [0, -a, 0],
  ];
}
