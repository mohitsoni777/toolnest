import { isRightAngle, normAngle, originForBoundsCorner, rotatedBounds } from "@/features/pdf/_shared/pdf-p0-1/geometry";

/** Pending clockwise rotation per 0-based page; pages without an entry are unchanged. */
export type RotationMap = Readonly<Record<number, number>>;

/** Add `delta` degrees (clockwise) to the given pages. Results are kept in [0, 360). */
export function addRotation(map: RotationMap, pages: Iterable<number>, delta: number): RotationMap {
  const next: Record<number, number> = { ...map };
  for (const p of pages) {
    const v = normAngle((next[p] ?? 0) + delta);
    if (Math.abs(v) < 1e-9) delete next[p];
    else next[p] = Math.round(v * 100) / 100;
  }
  return next;
}

/** Remove any pending rotation from the given pages. */
export function clearRotation(map: RotationMap, pages: Iterable<number>): RotationMap {
  const next: Record<number, number> = { ...map };
  for (const p of pages) delete next[p];
  return next;
}

/** Pages that will actually change. */
export function changedPages(map: RotationMap): number[] {
  return Object.keys(map)
    .map(Number)
    .filter((k) => normAngle(map[k]) !== 0)
    .sort((a, b) => a - b);
}

/** "90°", "12.5°" — empty for no rotation. */
export function rotationLabel(deg: number | undefined): string {
  const v = normAngle(deg ?? 0);
  if (v === 0) return "";
  return `${Number.isInteger(v) ? v : v.toFixed(1)}°`;
}

export type CustomFit = "fit" | "expand";

/**
 * Page layout for drawing a page rotated by a non-right angle: the new upright
 * page size, the scale of the content and where to put its origin.
 * `visW`/`visH` is the size readers show today; `boxW`/`boxH` the unrotated
 * page box; `existing` its current /Rotate; `angle` the extra clockwise turn.
 */
export function customRotationLayout(
  visW: number,
  visH: number,
  boxW: number,
  boxH: number,
  existing: number,
  angle: number,
  fit: CustomFit,
): { pageW: number; pageH: number; scale: number; x: number; y: number; ccw: number } {
  const bounds = rotatedBounds(visW, visH, angle);
  const pageW = fit === "expand" ? bounds.width : visW;
  const pageH = fit === "expand" ? bounds.height : visH;
  const scale = fit === "expand" ? 1 : Math.min(visW / bounds.width, visH / bounds.height);
  // The embedded page is unrotated; readers turned it clockwise by `existing`.
  const ccw = -(existing + angle);
  const w = boxW * scale;
  const h = boxH * scale;
  const b = rotatedBounds(w, h, ccw);
  const o = originForBoundsCorner(w, h, ccw, (pageW - b.width) / 2, (pageH - b.height) / 2);
  return { pageW, pageH, scale, x: o.x, y: o.y, ccw };
}

export { isRightAngle };
