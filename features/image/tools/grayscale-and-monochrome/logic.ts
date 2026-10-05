/** Grayscale, black & white and film-style conversions. Pure functions on RGBA bytes; no DOM access. */
import type { Pixels } from "@/features/image/_shared/image-p0-1/filters";

export type GrayMethod = "luminance" | "luma601" | "average" | "lightness" | "red" | "orange" | "yellow" | "green" | "blue" | "infrared";
export type Style = "gray" | "bw" | "film";
export type Dither = "none" | "floyd" | "ordered";
export type Tone = "neutral" | "warm" | "cool";

/** Channel weights (R, G, B). Filter mixes follow common black-and-white channel-mixer presets. */
export const MIXES: Record<Exclude<GrayMethod, "lightness">, [number, number, number]> = {
  luminance: [0.2126, 0.7152, 0.0722],
  luma601: [0.299, 0.587, 0.114],
  average: [1 / 3, 1 / 3, 1 / 3],
  red: [1, 0, 0],
  orange: [0.5, 0.5, 0],
  yellow: [0.34, 0.66, 0],
  green: [0.1, 0.7, 0.2],
  blue: [0, 0, 1],
  infrared: [-0.7, 2, -0.3],
};

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Gray value 0–255 of one color. */
export function grayValue(r: number, g: number, b: number, method: GrayMethod): number {
  if (method === "lightness") return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
  const [wr, wg, wb] = MIXES[method] ?? MIXES.luminance;
  return clamp255(wr * r + wg * g + wb * b);
}

/** Otsu's method: the level T (values ≥ T become white) that best separates dark and light pixels. */
export function otsuThreshold(hist: ArrayLike<number>): number {
  let total = 0;
  let sumAll = 0;
  for (let i = 0; i < 256; i++) {
    total += hist[i];
    sumAll += i * hist[i];
  }
  if (total === 0) return 128;
  let wB = 0;
  let sumB = 0;
  let best = -1;
  let first = 0;
  let last = 0;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sumAll - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best * (1 + 1e-12)) {
      best = between;
      first = t;
      last = t;
    } else if (Math.abs(between - best) <= best * 1e-12) {
      last = t;
    }
  }
  // Several levels can tie (e.g. two separate peaks); use the middle of them.
  return Math.round((first + last) / 2) + 1;
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * Turn gray values into pure black and white. For the dithered modes the threshold shifts the
 * overall brightness before dithering, so it still controls how dark the result is.
 */
export function toBlackWhite(gray: Uint8ClampedArray, w: number, h: number, threshold: number, dither: Dither): Uint8ClampedArray {
  const t = Math.max(1, Math.min(255, threshold));
  const out = new Uint8ClampedArray(w * h);
  if (dither === "none") {
    for (let i = 0; i < gray.length; i++) out[i] = gray[i] >= t ? 255 : 0;
    return out;
  }
  const shift = 128 - t;
  if (dither === "ordered") {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        out[i] = gray[i] + shift > (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) * 16 ? 255 : 0;
      }
    }
    return out;
  }
  // Floyd–Steinberg error diffusion.
  const buf = new Int16Array(gray.length);
  for (let i = 0; i < gray.length; i++) buf[i] = gray[i] + shift;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const old = buf[i];
      const nv = old >= 128 ? 255 : 0;
      out[i] = nv;
      const err = old - nv;
      if (x + 1 < w) buf[i + 1] += (err * 7) / 16;
      if (y + 1 < h) {
        if (x > 0) buf[i + w - 1] += (err * 3) / 16;
        buf[i + w] += (err * 5) / 16;
        if (x + 1 < w) buf[i + w + 1] += err / 16;
      }
    }
  }
  return out;
}

/** Gentle S-curve for a film look: deeper shadows and brighter highlights, black, white and mid-gray fixed. */
export function filmCurve(v: number, strength = 0.35): number {
  const x = v / 255;
  return 255 * (x + strength * (x * x * (3 - 2 * x) - x));
}

/** Deterministic pseudo-random value in [−1, 1) for pixel (x, y), so previews and downloads match. */
export function hashNoise(x: number, y: number): number {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca77);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae3d);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967296) * 2 - 1;
}

const TINTS: Record<Tone, [number, number, number]> = {
  neutral: [1, 1, 1],
  warm: [1.08, 0.97, 0.82],
  cool: [0.9, 0.98, 1.1],
};

/** Toned RGB for a gray value; the tint is strongest in the midtones so black and white stay neutral. */
export function toneRgb(g: number, tone: Tone): [number, number, number] {
  if (tone === "neutral") return [g, g, g];
  const x = g / 255;
  const k = 4 * x * (1 - x);
  const t = TINTS[tone];
  return [clamp255(g * (1 + (t[0] - 1) * k)), clamp255(g * (1 + (t[1] - 1) * k)), clamp255(g * (1 + (t[2] - 1) * k))];
}

export interface MonoSettings {
  style: Style;
  method: GrayMethod;
  /** −100…100 */
  contrast: number;
  threshold: number;
  autoThreshold: boolean;
  dither: Dither;
  /** 0–100 */
  grain: number;
  tone: Tone;
}

/**
 * Convert RGBA pixels in place. `scale` is the size relative to the original (smaller for the preview),
 * used to keep the visible strength of film grain the same at every size. Returns the threshold used
 * for black & white (null for other styles).
 */
export function processMono(px: Pixels, w: number, h: number, s: MonoSettings, scale = 1): number | null {
  const n = w * h;
  const gray = new Uint8ClampedArray(n);
  const k = 1 + Math.max(-100, Math.min(100, s.contrast)) / 100;
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const v = grayValue(px[p], px[p + 1], px[p + 2], s.method);
    gray[i] = k === 1 ? v : (v - 127.5) * k + 127.5;
  }
  let used: number | null = null;
  let final: Uint8ClampedArray = gray;
  if (s.style === "bw") {
    let t = s.threshold;
    if (s.autoThreshold) {
      const hist = new Uint32Array(256);
      for (let i = 0, p = 3; i < n; i++, p += 4) if (px[p] > 0) hist[gray[i]]++;
      t = otsuThreshold(hist);
    }
    used = Math.max(1, Math.min(255, Math.round(t)));
    final = toBlackWhite(gray, w, h, used, s.dither);
  } else if (s.style === "film") {
    const amp = (Math.max(0, Math.min(100, s.grain)) / 100) * 28 * Math.min(1, Math.max(0, scale));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const c = filmCurve(gray[i]);
        const mid = 1 - Math.abs((2 * c) / 255 - 1);
        gray[i] = amp > 0 ? c + amp * (0.35 + 0.65 * mid) * hashNoise(x, y) : c;
      }
    }
  }
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const g = final[i];
    if (s.style === "film" && s.tone !== "neutral") {
      const [r, gg, b] = toneRgb(g, s.tone);
      px[p] = r;
      px[p + 1] = gg;
      px[p + 2] = b;
    } else {
      px[p] = g;
      px[p + 1] = g;
      px[p + 2] = g;
    }
  }
  return used;
}
