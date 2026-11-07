export type CompressLevel = "lossless" | "balanced" | "strong";

export interface CompressSettings {
  level: CompressLevel;
  /** JPEG quality for recompressed images (balanced), 30–95. */
  imageQuality: number;
  /** Longest side of recompressed images in pixels (balanced); 0 keeps the resolution. */
  maxImagePx: number;
  /** Rendering resolution for strong mode. */
  dpi: number;
  /** JPEG quality for strong mode, 20–95. */
  pageQuality: number;
  grayscale: boolean;
}

export const DEFAULT_COMPRESS: CompressSettings = {
  level: "balanced",
  imageQuality: 72,
  maxImagePx: 2000,
  dpi: 110,
  pageQuality: 60,
  grayscale: false,
};

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

/**
 * Undo PNG row filters (FlateDecode /Predictor 10–15). Every row starts with a
 * filter-type byte. Returns the raw sample bytes, or throws for bad data.
 */
export function unpredictPng(data: Uint8Array, columns: number, colors: number, bpc: number): Uint8Array {
  const bpp = Math.max(1, Math.ceil((colors * bpc) / 8));
  const rowLen = Math.ceil((columns * colors * bpc) / 8);
  const rows = Math.floor(data.length / (rowLen + 1));
  const out = new Uint8Array(rows * rowLen);
  let prev = new Uint8Array(rowLen);
  for (let r = 0; r < rows; r++) {
    const start = r * (rowLen + 1);
    const type = data[start];
    const cur = out.subarray(r * rowLen, (r + 1) * rowLen);
    for (let i = 0; i < rowLen; i++) {
      const x = data[start + 1 + i];
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v: number;
      switch (type) {
        case 0:
          v = x;
          break;
        case 1:
          v = x + a;
          break;
        case 2:
          v = x + b;
          break;
        case 3:
          v = x + ((a + b) >> 1);
          break;
        case 4:
          v = x + paeth(a, b, c);
          break;
        default:
          throw new Error(`Unknown PNG filter type ${type}.`);
      }
      cur[i] = v & 255;
    }
    prev = cur;
  }
  return out;
}

/** Raw 8-bit gray or RGB samples -> RGBA pixels for a canvas. */
export function samplesToRgba(samples: Uint8Array, width: number, height: number, colors: 1 | 3): Uint8ClampedArray {
  const n = width * height;
  if (samples.length < n * colors) throw new Error("The image data is shorter than its size says.");
  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (colors === 1) {
      const g = samples[i];
      out[o] = g;
      out[o + 1] = g;
      out[o + 2] = g;
    } else {
      out[o] = samples[i * 3];
      out[o + 1] = samples[i * 3 + 1];
      out[o + 2] = samples[i * 3 + 2];
    }
    out[o + 3] = 255;
  }
  return out;
}

/** New pixel size that keeps the longest side within `maxPx` (0 = unchanged). */
export function fitWithin(width: number, height: number, maxPx: number): { width: number; height: number; scaled: boolean } {
  if (!maxPx || Math.max(width, height) <= maxPx) return { width, height, scaled: false };
  const k = maxPx / Math.max(width, height);
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)), scaled: true };
}

/** Browsers can't allocate canvases beyond these limits (Safari is the strictest). */
export const MAX_CANVAS_SIDE = 16384;
export const MAX_CANVAS_PIXELS = 40_000_000;

/** Render scale for a page of w×h points at `dpi`, reduced if the canvas would be too big. */
export function renderScale(w: number, h: number, dpi: number): { scale: number; dpi: number; reduced: boolean } {
  let scale = dpi / 72;
  const limits = [MAX_CANVAS_SIDE / (w * scale), MAX_CANVAS_SIDE / (h * scale), Math.sqrt(MAX_CANVAS_PIXELS / (w * h * scale * scale))];
  const k = Math.min(1, ...limits);
  scale *= k;
  return { scale, dpi: Math.round(scale * 72), reduced: k < 1 };
}

export interface ImageInfo {
  width: number;
  height: number;
  bpc: number | null;
  /** Filter names in order, e.g. ["FlateDecode"]. */
  filters: string[];
  /** Simple color space name or "ICCBased:3"; null if unknown/complex. */
  colorSpace: string | null;
  predictor: number;
  imageMask: boolean;
  hasMask: boolean;
  hasDecode: boolean;
  hasSMask: boolean;
  smaskMatte: boolean;
  byteLength: number;
}

export type ImagePlan =
  | { action: "skip"; reason: string }
  | { action: "recompress"; source: "jpeg" | "raw"; colors: 1 | 3; predictor: number; resize: boolean };

/** Decide whether an embedded image can be safely re-encoded as JPEG. */
export function planImage(i: ImageInfo, maxPx: number): ImagePlan {
  if (i.imageMask) return { action: "skip", reason: "stencil mask" };
  if (i.hasMask || i.hasDecode || i.smaskMatte) return { action: "skip", reason: "masked or remapped colors" };
  if (i.width * i.height < 4096 || i.byteLength < 8192) return { action: "skip", reason: "too small to matter" };
  if (i.filters.length !== 1) return { action: "skip", reason: "unsupported compression" };
  const cs = i.colorSpace;
  const colors: 1 | 3 | null = cs === "DeviceGray" || cs === "CalGray" || cs === "ICCBased:1" ? 1 : cs === "DeviceRGB" || cs === "CalRGB" || cs === "ICCBased:3" ? 3 : null;
  if (!colors) return { action: "skip", reason: "color space not supported (e.g. CMYK or indexed)" };
  const resize = !i.hasSMask && fitWithin(i.width, i.height, maxPx).scaled;
  if (i.filters[0] === "DCTDecode") return { action: "recompress", source: "jpeg", colors, predictor: 1, resize };
  if (i.filters[0] === "FlateDecode") {
    if (i.bpc !== 8) return { action: "skip", reason: "not 8-bit" };
    if (i.predictor !== 1 && i.predictor < 10) return { action: "skip", reason: "unsupported predictor" };
    return { action: "recompress", source: "raw", colors, predictor: i.predictor, resize };
  }
  return { action: "skip", reason: "unsupported compression" };
}

/** "Saved 2.3 MB (61%)" style numbers; negative savings mean the result grew. */
export function savings(before: number, after: number): { bytes: number; percent: number } {
  if (!(before > 0)) return { bytes: 0, percent: 0 };
  return { bytes: before - after, percent: ((before - after) / before) * 100 };
}
