/** Pure format helpers shared by the image-p0-1 tools. No DOM access. */

export type OutFormat = "png" | "jpeg" | "webp" | "avif";

export const FORMAT_MIME: Record<OutFormat, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
};
export const FORMAT_EXT: Record<OutFormat, string> = { png: "png", jpeg: "jpg", webp: "webp", avif: "avif" };
export const FORMAT_LABEL: Record<OutFormat, string> = { png: "PNG", jpeg: "JPG", webp: "WebP", avif: "AVIF" };

/** Formats whose encoder takes a quality setting. */
export function isLossy(f: OutFormat): boolean {
  return f !== "png";
}

/** Formats that can store transparency. */
export function keepsAlpha(f: OutFormat): boolean {
  return f !== "jpeg";
}

const LABEL_BY_MIME: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/jpg": "JPG",
  "image/pjpeg": "JPG",
  "image/png": "PNG",
  "image/apng": "PNG",
  "image/webp": "WebP",
  "image/gif": "GIF",
  "image/avif": "AVIF",
  "image/bmp": "BMP",
  "image/x-ms-bmp": "BMP",
  "image/svg+xml": "SVG",
  "image/tiff": "TIFF",
  "image/heic": "HEIC",
  "image/heif": "HEIF",
  "image/x-icon": "ICO",
  "image/vnd.microsoft.icon": "ICO",
};
const LABEL_BY_EXT: Record<string, string> = {
  jpg: "JPG",
  jpeg: "JPG",
  jfif: "JPG",
  png: "PNG",
  apng: "PNG",
  webp: "WebP",
  gif: "GIF",
  avif: "AVIF",
  bmp: "BMP",
  svg: "SVG",
  tif: "TIFF",
  tiff: "TIFF",
  heic: "HEIC",
  heif: "HEIF",
  ico: "ICO",
};

function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(i + 1).toLowerCase() : "";
}

/** Human label for a file's format, from its MIME type or, failing that, its extension. */
export function inputFormatLabel(type: string, name: string): string {
  const byType = LABEL_BY_MIME[type.toLowerCase()];
  if (byType) return byType;
  const ext = extOf(name);
  return LABEL_BY_EXT[ext] ?? (ext ? ext.toUpperCase() : "Unknown");
}

/** The writable output format that matches an input file, or null when the browser can't write that format. */
export function sameFormat(type: string, name = ""): OutFormat | null {
  const label = inputFormatLabel(type, name);
  if (label === "JPG") return "jpeg";
  if (label === "PNG") return "png";
  if (label === "WebP") return "webp";
  if (label === "AVIF") return "avif";
  return null;
}

export function isHeicFile(type: string, name: string): boolean {
  return /^image\/hei[cf]/i.test(type) || /\.(heic|heif)$/i.test(name);
}

export function isTiffFile(type: string, name: string): boolean {
  return type.toLowerCase() === "image/tiff" || /\.tiff?$/i.test(name);
}

function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

/** Simplest whole-number ratio ("4:3"), or a decimal ratio ("1.91:1") when the numbers would be large. */
export function aspectLabel(w: number, h: number): string {
  if (!(w > 0) || !(h > 0)) return "—";
  const g = gcd(w, h);
  const a = Math.round(w / g);
  const b = Math.round(h / g);
  if (a <= 32 && b <= 32) return `${a}:${b}`;
  const r = w / h;
  return r >= 1 ? `${Math.round(r * 100) / 100}:1` : `1:${Math.round((1 / r) * 100) / 100}`;
}

/** Largest scale (never above `max`) that fits w×h inside boxW×boxH. */
export function fitScale(w: number, h: number, boxW: number, boxH: number, max = 1): number {
  if (!(w > 0) || !(h > 0) || !(boxW > 0) || !(boxH > 0)) return 1;
  return Math.min(max, boxW / w, boxH / h);
}

/** Browsers can't create canvases larger than this on a side. */
export const MAX_CANVAS_SIDE = 16384;
/** Conservative pixel budget for one canvas (about 268 megapixels in Chrome, less on phones). */
export const MAX_CANVAS_PIXELS = 268_000_000;

/** Throws a readable error when a canvas of this size can't be created. */
export function assertCanvasSize(w: number, h: number): void {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) throw new Error("The result would be empty. Check your settings.");
  if (w > MAX_CANVAS_SIDE || h > MAX_CANVAS_SIDE) {
    throw new Error(`The result would be ${Math.round(w)} × ${Math.round(h)} px; browsers can't create images larger than ${MAX_CANVAS_SIDE.toLocaleString("en-US")} px on a side.`);
  }
  if (w * h > MAX_CANVAS_PIXELS) throw new Error("The result has too many pixels for the browser to process. Try a smaller image.");
}

function attrOf(tag: string, name: string): string | null {
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i").exec(tag);
  return m ? (m[2] ?? m[3] ?? "") : null;
}

/**
 * Give an SVG explicit pixel width/height so browsers can draw it at a fixed size.
 * Uses the viewBox (scaled up so the long side is at least `minLongSide`); returns null when it isn't an SVG.
 */
export function svgWithSize(svg: string, minLongSide = 1024): string | null {
  const m = /<svg\b[^>]*>/i.exec(svg);
  if (!m) return null;
  const tag = m[0];
  const vb = (attrOf(tag, "viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  let w = 300;
  let h = 150;
  if (vb.length === 4 && vb.every(Number.isFinite) && vb[2] > 0 && vb[3] > 0) {
    const k = Math.max(1, minLongSide / Math.max(vb[2], vb[3]));
    w = Math.round(vb[2] * k);
    h = Math.round(vb[3] * k);
  }
  const stripped = tag.replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, "");
  const sized = stripped.replace(/^<svg\b/i, `<svg width="${w}" height="${h}"`);
  return svg.slice(0, m.index) + sized + svg.slice(m.index + tag.length);
}

/** "photo.jpg" + "-edited" + "png" -> "photo-edited.png". */
export function outputName(name: string, suffix: string, ext: string): string {
  const i = name.lastIndexOf(".");
  const base = (i > 0 ? name.slice(0, i) : name) || "image";
  return `${base}${suffix}.${ext}`;
}

/** "Saved 62%" / "3% larger" / "Same size" for a before → after byte change. */
export function savingsText(before: number, after: number): string {
  if (!(before > 0)) return "";
  const pct = ((before - after) / before) * 100;
  if (Math.abs(pct) < 0.5) return "same size";
  return pct > 0 ? `${Math.round(pct)}% smaller` : `${Math.round(-pct)}% larger`;
}
