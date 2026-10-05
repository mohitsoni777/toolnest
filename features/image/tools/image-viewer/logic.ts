/** Pure view math for the image viewer: zoom, pan and quarter-turn rotation. No DOM access. */

export type QuarterTurns = 0 | 1 | 2 | 3;

export interface View {
  /** Screen (CSS) pixels per image pixel. */
  zoom: number;
  /** Image point shown at the center of the stage, in image pixels. */
  cx: number;
  cy: number;
  /** Clockwise quarter turns. */
  rot: QuarterTurns;
}

export const MIN_ZOOM = 0.01;
export const MAX_ZOOM = 64;
/** Zoom level from which the pixel grid can be drawn. */
export const GRID_MIN_ZOOM = 6;

/** Zoom presets used by the + / − buttons. */
export const ZOOM_STEPS = [0.02, 0.05, 0.1, 0.125, 0.25, 1 / 3, 0.5, 2 / 3, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64];

// [cos, sin] for 0°, 90°, 180°, 270° clockwise.
const TRIG: Record<QuarterTurns, [number, number]> = { 0: [1, 0], 1: [0, 1], 2: [-1, 0], 3: [0, -1] };

export function trig(rot: QuarterTurns): [number, number] {
  return TRIG[rot];
}

export function clampZoom(z: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
}

export function turn(rot: QuarterTurns, by: 1 | -1): QuarterTurns {
  return (((rot + by) % 4) + 4) % 4 as QuarterTurns;
}

/** Image size after rotating by quarter turns. */
export function rotatedSize(w: number, h: number, rot: QuarterTurns): { w: number; h: number } {
  return rot % 2 ? { w: h, h: w } : { w, h };
}

/** View that shows the whole image centered, with `pad` CSS pixels of margin. `maxZoom` 1 avoids enlarging small images. */
export function fitView(w: number, h: number, rot: QuarterTurns, stageW: number, stageH: number, maxZoom = Infinity, pad = 16): View {
  const r = rotatedSize(w, h, rot);
  const z = Math.min(maxZoom, Math.max(1, stageW - pad) / r.w, Math.max(1, stageH - pad) / r.h);
  return { zoom: clampZoom(z), cx: w / 2, cy: h / 2, rot };
}

/** Stage point (CSS px from the stage's top-left) -> image coordinates. */
export function toImage(v: View, stageW: number, stageH: number, sx: number, sy: number): { x: number; y: number } {
  const [c, s] = trig(v.rot);
  const dx = (sx - stageW / 2) / v.zoom;
  const dy = (sy - stageH / 2) / v.zoom;
  // Inverse rotation: R(−θ) = [[c, s], [−s, c]].
  return { x: v.cx + c * dx + s * dy, y: v.cy - s * dx + c * dy };
}

/** Image point -> stage point. */
export function toStage(v: View, stageW: number, stageH: number, ix: number, iy: number): { x: number; y: number } {
  const [c, s] = trig(v.rot);
  const dx = ix - v.cx;
  const dy = iy - v.cy;
  return { x: stageW / 2 + v.zoom * (c * dx - s * dy), y: stageH / 2 + v.zoom * (s * dx + c * dy) };
}

/** Change the zoom while keeping the image point under stage point (sx, sy) in place. */
export function zoomAt(v: View, stageW: number, stageH: number, sx: number, sy: number, zoom: number): View {
  const z = clampZoom(zoom);
  const p = toImage(v, stageW, stageH, sx, sy);
  const [c, s] = trig(v.rot);
  const dx = (sx - stageW / 2) / z;
  const dy = (sy - stageH / 2) / z;
  return { ...v, zoom: z, cx: p.x - (c * dx + s * dy), cy: p.y - (-s * dx + c * dy) };
}

/** Move the picture by a stage-pixel delta (dragging right moves the image right). */
export function panBy(v: View, dx: number, dy: number): View {
  const [c, s] = trig(v.rot);
  const ix = (c * dx + s * dy) / v.zoom;
  const iy = (-s * dx + c * dy) / v.zoom;
  return { ...v, cx: v.cx - ix, cy: v.cy - iy };
}

/** Keep the view centered somewhere on the image so it can't be dragged out of sight. */
export function clampCenter(v: View, w: number, h: number): View {
  return { ...v, cx: Math.min(w, Math.max(0, v.cx)), cy: Math.min(h, Math.max(0, v.cy)) };
}

/** Next preset zoom in the given direction. */
export function stepZoom(z: number, dir: 1 | -1): number {
  if (dir > 0) return ZOOM_STEPS.find((s) => s > z * 1.001) ?? MAX_ZOOM;
  return [...ZOOM_STEPS].reverse().find((s) => s < z * 0.999) ?? ZOOM_STEPS[0];
}

/** Whole-pixel range of the image visible on the stage (for drawing the pixel grid). */
export function visibleRange(v: View, stageW: number, stageH: number, w: number, h: number): { x0: number; x1: number; y0: number; y1: number } {
  const corners = [
    toImage(v, stageW, stageH, 0, 0),
    toImage(v, stageW, stageH, stageW, 0),
    toImage(v, stageW, stageH, 0, stageH),
    toImage(v, stageW, stageH, stageW, stageH),
  ];
  const xs = corners.map((p) => p.x);
  const ys = corners.map((p) => p.y);
  return {
    x0: Math.max(0, Math.floor(Math.min(...xs))),
    x1: Math.min(w, Math.ceil(Math.max(...xs))),
    y0: Math.max(0, Math.floor(Math.min(...ys))),
    y1: Math.min(h, Math.ceil(Math.max(...ys))),
  };
}

/** Pixel under a stage point, or null outside the image. */
export function pixelAt(v: View, stageW: number, stageH: number, sx: number, sy: number, w: number, h: number): { x: number; y: number } | null {
  const p = toImage(v, stageW, stageH, sx, sy);
  const x = Math.floor(p.x);
  const y = Math.floor(p.y);
  return x >= 0 && y >= 0 && x < w && y < h ? { x, y } : null;
}

export function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/** "25%", "100%", "1,600%". */
export function zoomLabel(z: number): string {
  const pct = z * 100;
  return `${pct < 10 ? Math.round(pct * 10) / 10 : Math.round(pct).toLocaleString("en-US")}%`;
}
