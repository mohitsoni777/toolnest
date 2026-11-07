/**
 * Page geometry shared by the PDF tools.
 *
 * "Visual" coordinates are what a reader shows: the visible page box (CropBox
 * clipped to the MediaBox) after the page's /Rotate is applied, with the origin
 * at the visual bottom-left and y pointing up, in PDF points (1/72 inch).
 * "PDF" coordinates are the page's own user space, which ignores /Rotate.
 */

export type Rotation = 0 | 90 | 180 | 270;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const PT_PER_MM = 72 / 25.4;
export const ptToMm = (pt: number) => pt / PT_PER_MM;
export const mmToPt = (mm: number) => mm * PT_PER_MM;

/** Any angle -> 0/90/180/270 (PDF /Rotate must be a multiple of 90; odd values are rounded). */
export function normRotation(deg: number): Rotation {
  if (!Number.isFinite(deg)) return 0;
  const q = Math.round(deg / 90) * 90;
  return ((((q % 360) + 360) % 360) as Rotation);
}

/** Any angle -> [0, 360). */
export function normAngle(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const a = ((deg % 360) + 360) % 360;
  return Math.abs(a - 360) < 1e-9 ? 0 : a;
}

export const isRightAngle = (deg: number) => Math.abs(deg / 90 - Math.round(deg / 90)) < 1e-9;

/** Size the reader shows for a page box with the given /Rotate. */
export function visualSize(box: Pick<Box, "width" | "height">, rot: Rotation): { width: number; height: number } {
  return rot === 90 || rot === 270 ? { width: box.height, height: box.width } : { width: box.width, height: box.height };
}

/** Visual point (u, v) -> PDF user-space point. */
export function visualToPdf(u: number, v: number, box: Box, rot: Rotation): { x: number; y: number } {
  switch (rot) {
    case 0:
      return { x: box.x + u, y: box.y + v };
    case 90:
      return { x: box.x + box.width - v, y: box.y + u };
    case 180:
      return { x: box.x + box.width - u, y: box.y + box.height - v };
    case 270:
      return { x: box.x + v, y: box.y + box.height - u };
  }
}

/** PDF user-space point -> visual point (inverse of visualToPdf). */
export function pdfToVisual(x: number, y: number, box: Box, rot: Rotation): { u: number; v: number } {
  const dx = x - box.x;
  const dy = y - box.y;
  switch (rot) {
    case 0:
      return { u: dx, v: dy };
    case 90:
      return { u: dy, v: box.width - dx };
    case 180:
      return { u: box.width - dx, v: box.height - dy };
    case 270:
      return { u: box.height - dy, v: dx };
  }
}

/** A rectangle in visual coordinates -> the same area as a PDF user-space box. */
export function visualRectToPdfBox(rect: Box, box: Box, rot: Rotation): Box {
  const a = visualToPdf(rect.x, rect.y, box, rot);
  const b = visualToPdf(rect.x + rect.width, rect.y + rect.height, box, rot);
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}

export function intersectBoxes(a: Box, b: Box): Box | null {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  if (x2 - x1 <= 0 || y2 - y1 <= 0) return null;
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

/**
 * Margins cut from a visual page (top/right/bottom/left in points) -> the
 * remaining visual rectangle. Returns null if nothing usable would remain.
 */
export function marginsToVisualRect(width: number, height: number, m: Margins, minSize = 1): Box | null {
  const w = width - m.left - m.right;
  const h = height - m.top - m.bottom;
  if ([m.top, m.right, m.bottom, m.left].some((x) => !Number.isFinite(x) || x < 0)) return null;
  if (w < minSize || h < minSize) return null;
  return { x: m.left, y: m.bottom, width: w, height: h };
}

/** Bounding box of a w×h rectangle rotated by `deg`. */
export function rotatedBounds(w: number, h: number, deg: number): { width: number; height: number } {
  const r = (deg * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  return { width: w * c + h * s, height: w * s + h * c };
}

/** Rotate a vector counter-clockwise by `deg`. */
export function rotateVec(x: number, y: number, deg: number): { x: number; y: number } {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return { x: x * c - y * s, y: x * s + y * c };
}

/**
 * Where to put the origin (the unrotated bottom-left corner) of a w×h box that
 * is drawn rotated counter-clockwise by `deg` around that origin, so that the
 * rotated box is centered on (cx, cy).
 */
export function originForCenteredBox(w: number, h: number, deg: number, cx: number, cy: number): { x: number; y: number } {
  const c = rotateVec(w / 2, h / 2, deg);
  return { x: cx - c.x, y: cy - c.y };
}

/**
 * Origin for a rotated box so that its axis-aligned bounding box has its
 * bottom-left corner at (left, bottom).
 */
export function originForBoundsCorner(w: number, h: number, deg: number, left: number, bottom: number): { x: number; y: number } {
  const corners = [rotateVec(0, 0, deg), rotateVec(w, 0, deg), rotateVec(0, h, deg), rotateVec(w, h, deg)];
  const minX = Math.min(...corners.map((p) => p.x));
  const minY = Math.min(...corners.map((p) => p.y));
  return { x: left - minX, y: bottom - minY };
}

export type HAlign = "left" | "center" | "right";
export type VAlign = "top" | "middle" | "bottom";

/** Center point of a box of size (w, h) aligned inside a page, keeping `margin` from the edges. */
export function alignedCenter(
  pageW: number,
  pageH: number,
  w: number,
  h: number,
  ha: HAlign,
  va: VAlign,
  marginX: number,
  marginY: number,
): { x: number; y: number } {
  const x = ha === "left" ? marginX + w / 2 : ha === "right" ? pageW - marginX - w / 2 : pageW / 2;
  const y = va === "bottom" ? marginY + h / 2 : va === "top" ? pageH - marginY - h / 2 : pageH / 2;
  return { x, y };
}

/** Named paper sizes in points (portrait). */
export const PAPER_SIZES: { name: string; width: number; height: number }[] = [
  { name: "A3", width: 841.89, height: 1190.55 },
  { name: "A4", width: 595.28, height: 841.89 },
  { name: "A5", width: 419.53, height: 595.28 },
  { name: "A6", width: 297.64, height: 419.53 },
  { name: "B4", width: 708.66, height: 1000.63 },
  { name: "B5", width: 498.9, height: 708.66 },
  { name: "Letter", width: 612, height: 792 },
  { name: "Legal", width: 612, height: 1008 },
  { name: "Tabloid", width: 792, height: 1224 },
  { name: "Executive", width: 521.86, height: 756 },
];

/** "A4", "Letter"… for a page size in points (either orientation, ±2 pt), or null. */
export function paperName(width: number, height: number): string | null {
  const [a, b] = width <= height ? [width, height] : [height, width];
  const hit = PAPER_SIZES.find((p) => Math.abs(p.width - a) <= 2 && Math.abs(p.height - b) <= 2);
  return hit ? hit.name : null;
}

/** "A4 portrait · 210 × 297 mm" style description of a visual page size. */
export function describePageSize(width: number, height: number): string {
  const name = paperName(width, height);
  const orient = Math.abs(width - height) < 1 ? "square" : width > height ? "landscape" : "portrait";
  const mm = `${Math.round(ptToMm(width))} × ${Math.round(ptToMm(height))} mm`;
  return name ? `${name} ${orient} · ${mm}` : `${orient[0].toUpperCase()}${orient.slice(1)} · ${mm}`;
}

/** "#rrggbb" -> [r, g, b] in 0..1 (black for invalid input). */
export function hexToRgb01(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [0, 0, 0];
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Scale that keeps a thumbnail of aspect `aspect` (width/height) inside a cell
 * of aspect `cell` after it is rotated by `deg` with CSS (object-contain sizing).
 */
export function thumbFitScale(aspect: number, deg: number, cell = 3 / 4): number {
  if (!Number.isFinite(aspect) || aspect <= 0 || normAngle(deg) === 0) return 1;
  // Displayed image size inside a cell of height 1 before rotation.
  const imgW = aspect < cell ? aspect : cell;
  const imgH = aspect < cell ? 1 : cell / aspect;
  const b = rotatedBounds(imgW, imgH, deg);
  return Math.min(1, cell / b.width, 1 / b.height);
}
