/** Pure encoders and helpers for the image format converter. No DOM access. */

export type Target = "png" | "jpeg" | "webp" | "avif" | "bmp" | "ico";

export const TARGET_LABEL: Record<Target, string> = { png: "PNG", jpeg: "JPG", webp: "WebP", avif: "AVIF", bmp: "BMP", ico: "ICO" };
export const TARGET_EXT: Record<Target, string> = { png: "png", jpeg: "jpg", webp: "webp", avif: "avif", bmp: "bmp", ico: "ico" };

export const ICO_SETS: Record<string, number[]> = {
  favicon: [16, 32, 48],
  windows: [16, 24, 32, 48, 64, 128, 256],
  "256": [256],
};

/** "#ff8800" -> [255, 136, 0]; invalid input gives white. */
export function parseHex(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [255, 255, 255];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Encode RGBA pixels (row-major, top-down) as a Windows BMP.
 * 24-bit composites transparent pixels over `bg`; 32-bit keeps alpha using a BITMAPV4HEADER
 * with explicit channel masks, which is what image editors and browsers expect.
 */
export function encodeBmp(rgba: ArrayLike<number>, w: number, h: number, alpha: boolean, bg: [number, number, number] = [255, 255, 255]): Uint8Array<ArrayBuffer> {
  if (w < 1 || h < 1 || rgba.length < w * h * 4) throw new Error("No pixels to encode.");
  const bpp = alpha ? 32 : 24;
  const rowSize = Math.ceil((bpp * w) / 32) * 4;
  const pixelBytes = rowSize * h;
  const headerSize = alpha ? 108 : 40;
  const offset = 14 + headerSize;
  const buf = new Uint8Array(offset + pixelBytes);
  const dv = new DataView(buf.buffer);
  buf[0] = 0x42; // "B"
  buf[1] = 0x4d; // "M"
  dv.setUint32(2, buf.length, true);
  dv.setUint32(10, offset, true);
  dv.setUint32(14, headerSize, true);
  dv.setInt32(18, w, true);
  dv.setInt32(22, h, true); // positive height = bottom-up rows
  dv.setUint16(26, 1, true);
  dv.setUint16(28, bpp, true);
  dv.setUint32(30, alpha ? 3 : 0, true); // BI_BITFIELDS or BI_RGB
  dv.setUint32(34, pixelBytes, true);
  dv.setInt32(38, 2835, true); // 72 dpi in pixels per meter
  dv.setInt32(42, 2835, true);
  if (alpha) {
    dv.setUint32(54, 0x00ff0000, true);
    dv.setUint32(58, 0x0000ff00, true);
    dv.setUint32(62, 0x000000ff, true);
    dv.setUint32(66, 0xff000000, true);
    dv.setUint32(70, 0x73524742, true); // LCS_sRGB
  }
  for (let y = 0; y < h; y++) {
    const src = (h - 1 - y) * w * 4;
    let o = offset + y * rowSize;
    for (let x = 0; x < w; x++) {
      const i = src + x * 4;
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      const a = rgba[i + 3];
      if (alpha) {
        buf[o++] = b;
        buf[o++] = g;
        buf[o++] = r;
        buf[o++] = a;
      } else {
        const k = a / 255;
        buf[o++] = Math.round(b * k + bg[2] * (1 - k));
        buf[o++] = Math.round(g * k + bg[1] * (1 - k));
        buf[o++] = Math.round(r * k + bg[0] * (1 - k));
      }
    }
  }
  return buf;
}

/** Pack PNG-encoded square images (each ≤ 256 px) into a .ico file. */
export function buildIco(images: { size: number; png: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  if (!images.length) throw new Error("No icon sizes to write.");
  const sorted = [...images].sort((a, b) => a.size - b.size);
  const headerBytes = 6 + 16 * sorted.length;
  const total = headerBytes + sorted.reduce((s, im) => s + im.png.length, 0);
  const buf = new Uint8Array(total);
  const dv = new DataView(buf.buffer);
  dv.setUint16(0, 0, true);
  dv.setUint16(2, 1, true); // 1 = icon
  dv.setUint16(4, sorted.length, true);
  let offset = headerBytes;
  sorted.forEach((im, i) => {
    if (im.size < 1 || im.size > 256) throw new Error("Icon sizes must be between 1 and 256 px.");
    const e = 6 + i * 16;
    buf[e] = im.size === 256 ? 0 : im.size; // 0 means 256
    buf[e + 1] = im.size === 256 ? 0 : im.size;
    buf[e + 2] = 0; // no palette
    buf[e + 3] = 0;
    dv.setUint16(e + 4, 1, true); // color planes
    dv.setUint16(e + 6, 32, true); // bits per pixel
    dv.setUint32(e + 8, im.png.length, true);
    dv.setUint32(e + 12, offset, true);
    buf.set(im.png, offset);
    offset += im.png.length;
  });
  return buf;
}

/**
 * Where to draw a w×h image on a size×size square: "fit" keeps the whole picture with
 * transparent padding, "fill" crops the center so the square is covered.
 */
export function squareRect(w: number, h: number, size: number, mode: "fit" | "fill"): { x: number; y: number; width: number; height: number } {
  const k = mode === "fit" ? Math.min(size / w, size / h) : Math.max(size / w, size / h);
  const width = w * k;
  const height = h * k;
  return { x: (size - width) / 2, y: (size - height) / 2, width, height };
}

export function isLossyTarget(t: Target): boolean {
  return t === "jpeg" || t === "webp" || t === "avif";
}

/** Whether the target format keeps transparency with the given options. */
export function targetKeepsAlpha(t: Target, bmpAlpha: boolean): boolean {
  return t === "png" || t === "webp" || t === "avif" || t === "ico" || (t === "bmp" && bmpAlpha);
}
