/** Pure flip geometry for the image flipper. No DOM access. */

export type FlipMode = "horizontal" | "vertical" | "both";

/** Canvas transform [a, b, c, d, e, f] that mirrors a w×h image in place. */
export function flipMatrix(mode: FlipMode, w: number, h: number): [number, number, number, number, number, number] {
  if (mode === "vertical") return [1, 0, 0, -1, 0, h];
  if (mode === "both") return [-1, 0, 0, -1, w, h];
  return [-1, 0, 0, 1, w, 0];
}

/** Where a pixel's top-left corner lands under a canvas transform. */
export function mapPoint(m: [number, number, number, number, number, number], x: number, y: number): { x: number; y: number } {
  return { x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] };
}

/** Flip RGBA pixels into a new array (reference implementation of the canvas transform). */
export function flipPixels(px: Uint8ClampedArray, w: number, h: number, mode: FlipMode): Uint8ClampedArray {
  const out = new Uint8ClampedArray(px.length);
  const fx = mode !== "vertical";
  const fy = mode !== "horizontal";
  for (let y = 0; y < h; y++) {
    const sy = fy ? h - 1 - y : y;
    for (let x = 0; x < w; x++) {
      const sx = fx ? w - 1 - x : x;
      const s = (sy * w + sx) * 4;
      const d = (y * w + x) * 4;
      out[d] = px[s];
      out[d + 1] = px[s + 1];
      out[d + 2] = px[s + 2];
      out[d + 3] = px[s + 3];
    }
  }
  return out;
}
