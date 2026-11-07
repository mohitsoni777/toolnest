import { marginsToVisualRect, type Margins } from "@/features/pdf/_shared/pdf-p0-1/geometry";

export type Handle = "move" | "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export const ZERO_MARGINS: Margins = { top: 0, right: 0, bottom: 0, left: 0 };

/** Smallest crop area allowed, in points (about 7 mm). */
export const MIN_CROP = 20;

/**
 * New margins after dragging a handle by (dx, dy) points in screen direction
 * (y grows downward). Margins never go below 0 and the area never below `min`.
 */
export function applyDrag(start: Margins, handle: Handle, dx: number, dy: number, width: number, height: number, min = MIN_CROP): Margins {
  let { top, right, bottom, left } = start;
  if (handle === "move") {
    const cx = Math.min(Math.max(dx, -left), right);
    const cy = Math.min(Math.max(dy, -top), bottom);
    return { top: top + cy, bottom: bottom - cy, left: left + cx, right: right - cx };
  }
  if (handle.includes("n")) top = Math.min(Math.max(0, top + dy), height - bottom - min);
  if (handle.includes("s")) bottom = Math.min(Math.max(0, bottom - dy), height - top - min);
  if (handle.includes("w")) left = Math.min(Math.max(0, left + dx), width - right - min);
  if (handle.includes("e")) right = Math.min(Math.max(0, right - dx), width - left - min);
  return { top, right, bottom, left };
}

/**
 * Bounding box of the non-white pixels in RGBA data (rows top to bottom), or
 * null for a blank page. `threshold` is the brightness above which a pixel
 * counts as background.
 */
export function contentBounds(data: Uint8ClampedArray, w: number, h: number, threshold = 240): { x0: number; y0: number; x1: number; y1: number } | null {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      const i = row + x * 4;
      const a = data[i + 3];
      if (a < 16) continue;
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < threshold) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

/** Pixel content bounds of a w×h rendering -> margins in points with `pad` points of breathing room. */
export function boundsToMargins(b: { x0: number; y0: number; x1: number; y1: number }, w: number, h: number, pageW: number, pageH: number, pad: number): Margins {
  const sx = pageW / w;
  const sy = pageH / h;
  return {
    left: Math.max(0, b.x0 * sx - pad),
    top: Math.max(0, b.y0 * sy - pad),
    right: Math.max(0, (w - b.x1) * sx - pad),
    bottom: Math.max(0, (h - b.y1) * sy - pad),
  };
}

/** Pages (1-based) that are too small for the margins. */
export function pagesTooSmall(sizes: { width: number; height: number }[], m: Margins, targets: number[]): number[] {
  return targets.filter((i) => !marginsToVisualRect(sizes[i].width, sizes[i].height, m, MIN_CROP)).map((i) => i + 1);
}

export const isZeroMargins = (m: Margins) => m.top === 0 && m.right === 0 && m.bottom === 0 && m.left === 0;

/** Round margins for display/storage (0.01 pt). */
export function roundMargins(m: Margins): Margins {
  const r = (x: number) => Math.round(x * 100) / 100;
  return { top: r(m.top), right: r(m.right), bottom: r(m.bottom), left: r(m.left) };
}
