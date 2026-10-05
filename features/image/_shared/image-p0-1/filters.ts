/**
 * Pure pixel operations on RGBA byte arrays (the ImageData.data layout).
 * No DOM access, so they run in tests and work the same for the preview and the full-size export.
 */

export type Pixels = Uint8ClampedArray;

/** Rec. 709 luminance of 8-bit RGB values (0–255). */
export function luma709(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Build a 256-entry lookup table from a function of v in 0–255 (results are rounded and clamped). */
export function makeLut(fn: (v: number) => number): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) lut[v] = fn(v);
  return lut;
}

/** Apply a lookup table to the R, G and B channels in place. Alpha is untouched. */
export function applyLut(px: Pixels, lut: ArrayLike<number>): void {
  for (let i = 0; i < px.length; i += 4) {
    px[i] = lut[px[i]];
    px[i + 1] = lut[px[i + 1]];
    px[i + 2] = lut[px[i + 2]];
  }
}

/** True when any pixel is not fully opaque. */
export function hasTransparency(px: Pixels): boolean {
  for (let i = 3; i < px.length; i += 4) if (px[i] !== 255) return true;
  return false;
}

/** Luminance histogram with 256 bins. Fully transparent pixels are ignored. */
export function lumaHistogram(px: Pixels): Uint32Array {
  const hist = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    hist[(0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2] + 0.5) | 0]++;
  }
  return hist;
}

export interface ToneStats {
  /** Mean luminance 0–255. */
  mean: number;
  /** Standard deviation of luminance (RMS contrast) 0–~128. */
  stdDev: number;
  /** Percent of pixels at pure black / pure white. */
  clippedLow: number;
  clippedHigh: number;
  count: number;
}

export function histogramStats(hist: ArrayLike<number>): ToneStats {
  let n = 0;
  let sum = 0;
  for (let i = 0; i < 256; i++) {
    n += hist[i];
    sum += i * hist[i];
  }
  if (n === 0) return { mean: 0, stdDev: 0, clippedLow: 0, clippedHigh: 0, count: 0 };
  const mean = sum / n;
  let v = 0;
  for (let i = 0; i < 256; i++) v += (i - mean) * (i - mean) * hist[i];
  return { mean, stdDev: Math.sqrt(v / n), clippedLow: (hist[0] / n) * 100, clippedHigh: (hist[255] / n) * 100, count: n };
}

/** Bin at which the cumulative histogram reaches fraction p (0–1). */
export function percentile(hist: ArrayLike<number>, p: number): number {
  let n = 0;
  for (let i = 0; i < 256; i++) n += hist[i];
  if (n === 0) return 0;
  const target = Math.max(0, Math.min(1, p)) * n;
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= target && acc > 0) return i;
  }
  return 255;
}

/** Multiply RGB by alpha so blurs don't pull dark fringes in from transparent areas. */
export function premultiply(px: Pixels): void {
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    if (a === 255) continue;
    const k = a / 255;
    px[i] *= k;
    px[i + 1] *= k;
    px[i + 2] *= k;
  }
}

export function unpremultiply(px: Pixels): void {
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    if (a === 255 || a === 0) continue;
    const k = 255 / a;
    px[i] *= k;
    px[i + 1] *= k;
    px[i + 2] *= k;
  }
}

/** Horizontal moving-average pass (window 2r+1) with edge pixels repeated. */
function boxPassH(src: Pixels, dst: Pixels, w: number, h: number, r: number): void {
  const inv = 1 / (2 * r + 1);
  const last = w - 1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    let s0 = 0;
    let s1 = 0;
    let s2 = 0;
    let s3 = 0;
    for (let k = -r; k <= r; k++) {
      const i = row + (k < 0 ? 0 : k > last ? last : k) * 4;
      s0 += src[i];
      s1 += src[i + 1];
      s2 += src[i + 2];
      s3 += src[i + 3];
    }
    for (let x = 0; x < w; x++) {
      const o = row + x * 4;
      dst[o] = s0 * inv;
      dst[o + 1] = s1 * inv;
      dst[o + 2] = s2 * inv;
      dst[o + 3] = s3 * inv;
      const ax = x + r + 1;
      const sx = x - r;
      const ai = row + (ax > last ? last : ax) * 4;
      const si = row + (sx < 0 ? 0 : sx) * 4;
      s0 += src[ai] - src[si];
      s1 += src[ai + 1] - src[si + 1];
      s2 += src[ai + 2] - src[si + 2];
      s3 += src[ai + 3] - src[si + 3];
    }
  }
}

/** Vertical moving-average pass, walking rows so memory access stays sequential. */
function boxPassV(src: Pixels, dst: Pixels, w: number, h: number, r: number): void {
  const stride = w * 4;
  const last = h - 1;
  const sums = new Float64Array(stride);
  for (let k = -r; k <= r; k++) {
    const start = (k < 0 ? 0 : k > last ? last : k) * stride;
    for (let i = 0; i < stride; i++) sums[i] += src[start + i];
  }
  const inv = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const o = y * stride;
    for (let i = 0; i < stride; i++) dst[o + i] = sums[i] * inv;
    const add = (y + r + 1 > last ? last : y + r + 1) * stride;
    const sub = (y - r < 0 ? 0 : y - r) * stride;
    for (let i = 0; i < stride; i++) sums[i] += src[add + i] - src[sub + i];
  }
}

/**
 * Widths of n successive box blurs whose combined variance approximates a Gaussian with this sigma
 * (Kutskir's method). Every width is odd.
 */
export function boxesForGauss(sigma: number, n = 3): number[] {
  const wIdeal = Math.sqrt((12 * sigma * sigma) / n + 1);
  let wl = Math.floor(wIdeal);
  if (wl % 2 === 0) wl--;
  const wu = wl + 2;
  const mIdeal = (12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4);
  const m = Math.round(mIdeal);
  const sizes: number[] = [];
  for (let i = 0; i < n; i++) sizes.push(i < m ? wl : wu);
  return sizes;
}

/** Normalized 1-D Gaussian kernel covering ±3 sigma. */
export function gaussianKernel(sigma: number): { k: Float32Array; r: number } {
  const r = Math.max(1, Math.ceil(sigma * 3));
  const k = new Float32Array(2 * r + 1);
  let sum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    k[i + r] = v;
    sum += v;
  }
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  return { k, r };
}

function convPassH(src: Pixels, dst: Pixels, w: number, h: number, k: Float32Array, r: number): void {
  const last = w - 1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      let a0 = 0;
      let a1 = 0;
      let a2 = 0;
      let a3 = 0;
      for (let j = -r; j <= r; j++) {
        const xx = x + j < 0 ? 0 : x + j > last ? last : x + j;
        const i = row + xx * 4;
        const kv = k[j + r];
        a0 += src[i] * kv;
        a1 += src[i + 1] * kv;
        a2 += src[i + 2] * kv;
        a3 += src[i + 3] * kv;
      }
      const o = row + x * 4;
      dst[o] = a0;
      dst[o + 1] = a1;
      dst[o + 2] = a2;
      dst[o + 3] = a3;
    }
  }
}

function convPassV(src: Pixels, dst: Pixels, w: number, h: number, k: Float32Array, r: number): void {
  const stride = w * 4;
  const last = h - 1;
  const acc = new Float32Array(stride);
  for (let y = 0; y < h; y++) {
    acc.fill(0);
    for (let j = -r; j <= r; j++) {
      const yy = y + j < 0 ? 0 : y + j > last ? last : y + j;
      const start = yy * stride;
      const kv = k[j + r];
      for (let i = 0; i < stride; i++) acc[i] += src[start + i] * kv;
    }
    const o = y * stride;
    for (let i = 0; i < stride; i++) dst[o + i] = acc[i];
  }
}

/** Box (mean) blur in place: every pixel becomes the average of a (2r+1)² square. */
export function boxBlur(px: Pixels, w: number, h: number, radius: number): void {
  const r = Math.round(radius);
  if (r < 1 || w < 1 || h < 1) return;
  const alpha = hasTransparency(px);
  if (alpha) premultiply(px);
  const tmp = new Uint8ClampedArray(px.length);
  boxPassH(px, tmp, w, h, r);
  boxPassV(tmp, px, w, h, r);
  if (alpha) unpremultiply(px);
}

/**
 * Gaussian blur in place with standard deviation `sigma` (the same meaning as CSS blur()).
 * Small sigmas use an exact kernel; larger ones use three box blurs, which is within a few percent
 * of a true Gaussian and runs in the same time for any radius.
 */
export function gaussianBlur(px: Pixels, w: number, h: number, sigma: number): void {
  if (!(sigma >= 0.3) || w < 1 || h < 1) return;
  const alpha = hasTransparency(px);
  if (alpha) premultiply(px);
  const tmp = new Uint8ClampedArray(px.length);
  if (sigma < 2.5) {
    const { k, r } = gaussianKernel(sigma);
    convPassH(px, tmp, w, h, k, r);
    convPassV(tmp, px, w, h, k, r);
  } else {
    for (const size of boxesForGauss(sigma, 3)) {
      const r = (size - 1) / 2;
      if (r < 1) continue;
      boxPassH(px, tmp, w, h, r);
      boxPassV(tmp, px, w, h, r);
    }
  }
  if (alpha) unpremultiply(px);
}

/**
 * Unsharp mask in place: pixel + amount × (pixel − blurred pixel).
 * Pixels whose largest channel difference is below `threshold` (0–255) are left alone,
 * which keeps flat areas and noise from being sharpened.
 */
export function unsharpMask(px: Pixels, w: number, h: number, amount: number, sigma: number, threshold = 0): void {
  if (!(amount > 0)) return;
  const blurred = new Uint8ClampedArray(px);
  gaussianBlur(blurred, w, h, sigma);
  for (let i = 0; i < px.length; i += 4) {
    const dr = px[i] - blurred[i];
    const dg = px[i + 1] - blurred[i + 1];
    const db = px[i + 2] - blurred[i + 2];
    if (threshold > 0 && Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db)) < threshold) continue;
    px[i] = px[i] + amount * dr;
    px[i + 1] = px[i + 1] + amount * dg;
    px[i + 2] = px[i + 2] + amount * db;
  }
}

/** Classic 3×3 sharpening kernel [0 −a 0; −a 1+4a −a; 0 −a 0] in place, edges repeated. */
export function sharpen3x3(px: Pixels, w: number, h: number, amount: number): void {
  if (!(amount > 0) || w < 1 || h < 1) return;
  const src = new Uint8ClampedArray(px);
  const stride = w * 4;
  const center = 1 + 4 * amount;
  for (let y = 0; y < h; y++) {
    const up = (y > 0 ? y - 1 : 0) * stride;
    const row = y * stride;
    const dn = (y < h - 1 ? y + 1 : y) * stride;
    for (let x = 0; x < w; x++) {
      const xl = (x > 0 ? x - 1 : 0) * 4;
      const xc = x * 4;
      const xr = (x < w - 1 ? x + 1 : x) * 4;
      for (let c = 0; c < 3; c++) {
        px[row + xc + c] =
          center * src[row + xc + c] - amount * (src[up + xc + c] + src[dn + xc + c] + src[row + xl + c] + src[row + xr + c]);
      }
    }
  }
}
