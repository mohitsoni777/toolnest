/** Pure planning logic for the image compressor. Encoding itself happens in the browser (index.tsx). */
import { FORMAT_LABEL, sameFormat, type OutFormat } from "@/features/image/_shared/image-p0-1/formats";

export type FormatChoice = "auto" | OutFormat;

export interface Support {
  webp: boolean | null;
  avif: boolean | null;
}

export interface Settings {
  mode: "quality" | "target";
  /** 0–1 encoder quality for JPG, WebP and AVIF. */
  quality: number;
  /** Target size in bytes (target mode). */
  targetBytes: number;
  format: FormatChoice;
  /** Palette size for lossy PNG; 0 keeps PNG lossless. */
  pngColors: number;
  /** Longest side limit in pixels, or null for no resize. */
  maxSide: number | null;
}

/** Scale w×h down so the longest side is at most maxSide (never enlarges). */
export function limitSize(w: number, h: number, maxSide: number | null): { width: number; height: number; resized: boolean } {
  if (!maxSide || maxSide <= 0 || Math.max(w, h) <= maxSide) return { width: w, height: h, resized: false };
  const k = maxSide / Math.max(w, h);
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)), resized: true };
}

const can = (f: OutFormat, s: Support) => (f === "webp" ? s.webp !== false : f === "avif" ? s.avif === true : true);

/**
 * Output format for one file. "auto" keeps JPG, PNG and WebP (and AVIF where the browser can write it);
 * other inputs become JPG, or PNG when they have transparency or are graphics (GIF, SVG, ICO).
 */
export function resolveFormat(type: string, name: string, choice: FormatChoice, support: Support, transparent: boolean): { format: OutFormat; note: string | null } {
  const photoFallback: OutFormat = transparent ? "png" : "jpeg";
  if (choice !== "auto") {
    if (can(choice, support)) return { format: choice, note: null };
    const alt: OutFormat = choice === "avif" && support.webp !== false ? "webp" : photoFallback;
    return { format: alt, note: `${FORMAT_LABEL[choice]} isn't supported by this browser, saved as ${FORMAT_LABEL[alt]}` };
  }
  const same = sameFormat(type, name);
  if (same && can(same, support)) return { format: same, note: null };
  if (same === "avif" || same === "webp") {
    const alt: OutFormat = same === "avif" && support.webp !== false ? "webp" : photoFallback;
    return { format: alt, note: `this browser can't write ${FORMAT_LABEL[same]}, saved as ${FORMAT_LABEL[alt]}` };
  }
  if (/gif|svg|icon/i.test(type) || /\.(gif|svg|ico)$/i.test(name)) return { format: "png", note: null };
  return { format: photoFallback, note: null };
}

/** browser-image-compression maps PNG "quality" to a color count of 4096 × quality. */
export function colorsToQuality(colors: number): number {
  return Math.max(1, Math.min(4096, colors)) / 4096;
}

export interface Trial<T> {
  q: number;
  size: number;
  data: T;
}

/**
 * Highest quality in [lo, hi] whose encoded size fits under `target`, found by bisection.
 * Returns null when even the lowest quality is too big.
 */
export async function searchQuality<T>(
  encode: (q: number) => Promise<{ size: number; data: T }>,
  target: number,
  lo = 0.05,
  hi = 0.95,
  steps = 6,
): Promise<Trial<T> | null> {
  const top = await encode(hi);
  if (top.size <= target) return { q: hi, ...top };
  const bottom = await encode(lo);
  if (bottom.size > target) return null;
  let best: Trial<T> = { q: lo, ...bottom };
  let a = lo;
  let b = hi;
  for (let i = 0; i < steps; i++) {
    const m = (a + b) / 2;
    const r = await encode(m);
    if (r.size <= target) {
      best = { q: m, ...r };
      a = m;
    } else {
      b = m;
    }
  }
  return best;
}

/** Next smaller size to try when even the lowest quality is over the target (file size scales roughly with pixel count). */
export function shrinkFor(size: number, target: number, w: number, h: number): { width: number; height: number } {
  const k = Math.min(0.9, Math.max(0.3, Math.sqrt(target / Math.max(1, size)) * 0.95));
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
}

/** Short summary for a result row, e.g. "was 3.1 MB · 74% smaller · 4032 × 3024 · JPG 75%". */
export function resultNote(parts: { before: string; pct: number; width: number; height: number; label: string; extra?: (string | null)[] }): string {
  const change = Math.abs(parts.pct) < 0.5 ? "same size" : parts.pct > 0 ? `${Math.round(parts.pct)}% smaller` : `${Math.round(-parts.pct)}% larger`;
  return [`was ${parts.before}`, change, `${parts.width} × ${parts.height}`, parts.label, ...(parts.extra ?? [])].filter(Boolean).join(" · ");
}

export function percentSaved(before: number, after: number): number {
  return before > 0 ? ((before - after) / before) * 100 : 0;
}

/** Width and height from the IHDR chunk of PNG bytes, or null when they aren't a PNG. */
export function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length < 24 || sig.some((b, i) => bytes[i] !== b)) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: dv.getUint32(16), height: dv.getUint32(20) };
}
