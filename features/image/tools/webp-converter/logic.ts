/** Pure helpers for the WebP converter. No DOM access. */

export interface WebpInfo {
  kind: "lossy" | "lossless" | "extended";
  /** Whether the image data inside is lossless (VP8L). */
  lossless: boolean;
  animated: boolean;
  alpha: boolean;
  width: number;
  height: number;
}

const fourcc = (b: Uint8Array, o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

/** Read the RIFF/WebP header: compression, animation, alpha and canvas size. Null when not a WebP. */
export function webpInfo(bytes: Uint8Array): WebpInfo | null {
  if (bytes.length < 25 || fourcc(bytes, 0) !== "RIFF" || fourcc(bytes, 8) !== "WEBP") return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const first = fourcc(bytes, 12);
  if (first === "VP8 ") {
    if (bytes.length < 30) return null;
    // Lossy key frame: 3-byte tag, start code 9d 01 2a, then 14-bit width and height.
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) return null;
    return { kind: "lossy", lossless: false, animated: false, alpha: false, width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
  }
  if (first === "VP8L") {
    if (bytes[20] !== 0x2f) return null;
    const v = dv.getUint32(21, true);
    return { kind: "lossless", lossless: true, animated: false, alpha: ((v >>> 28) & 1) === 1, width: (v & 0x3fff) + 1, height: ((v >>> 14) & 0x3fff) + 1 };
  }
  if (first === "VP8X") {
    if (bytes.length < 30) return null;
    const flags = bytes[20];
    const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
    const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
    // Walk the chunks to see whether the image data is lossless.
    let lossless = false;
    let o = 12;
    while (o + 8 <= bytes.length) {
      const id = fourcc(bytes, o);
      const size = dv.getUint32(o + 4, true);
      if (id === "VP8L") {
        lossless = true;
        break;
      }
      if (id === "VP8 ") break;
      if (id === "ANMF" && o + 24 + 8 <= bytes.length) {
        // An animation frame wraps its own image chunk after a 16-byte frame header.
        if (fourcc(bytes, o + 24) === "VP8L") lossless = true;
        break;
      }
      o += 8 + size + (size & 1);
    }
    return { kind: "extended", lossless, animated: (flags & 0x02) !== 0, alpha: (flags & 0x10) !== 0, width, height };
  }
  return null;
}

/** Short description, e.g. "WebP, lossless, transparent, animated · 800 × 600". */
export function describeWebp(info: WebpInfo): string {
  const parts = ["WebP", info.lossless ? "lossless" : "lossy"];
  if (info.alpha) parts.push("transparent");
  if (info.animated) parts.push("animated (first frame converts)");
  return `${parts.join(", ")} · ${info.width} × ${info.height}`;
}

export function isWebpFile(type: string, name: string): boolean {
  return type.toLowerCase() === "image/webp" || /\.webp$/i.test(name);
}

/** "62% smaller", "2.4× larger" (big increases read better as a ratio), or "same size". */
export function sizeChangeText(before: number, after: number): string {
  if (!(before > 0)) return "";
  if (after >= before * 1.5) return `${Math.round((after / before) * 10) / 10}× larger`;
  const pct = ((before - after) / before) * 100;
  if (Math.abs(pct) < 0.5) return "same size";
  return pct > 0 ? `${Math.round(pct)}% smaller` : `${Math.round(-pct)}% larger`;
}
