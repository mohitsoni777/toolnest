/**
 * Pure byte-level helpers for the metadata viewer: format sniffing, reading PNG text and JPEG comments,
 * and removing metadata from JPEG, PNG and WebP files without re-encoding the pixels.
 */
import { unzlibSync } from "fflate";

export type Sniffed = "jpeg" | "png" | "webp" | "gif" | "heic" | "avif" | "tiff" | "bmp" | "unknown";

const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

/** Identify the file format from its first bytes. */
export function sniffFormat(b: Uint8Array): Sniffed {
  if (b.length < 12) return "unknown";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x89 && ascii(b, 1, 3) === "PNG") return "png";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") return "webp";
  if (ascii(b, 0, 4) === "GIF8") return "gif";
  if (ascii(b, 0, 4) === "II*\0" || ascii(b, 0, 4) === "MM\0*") return "tiff";
  if (b[0] === 0x42 && b[1] === 0x4d) return "bmp";
  if (ascii(b, 4, 4) === "ftyp") {
    const boxSize = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(0);
    const brands = ascii(b, 8, Math.max(4, Math.min(boxSize, b.length, 64) - 8));
    if (/avi[fs]/.test(brands)) return "avif";
    if (/hei[cxms]|hev[cx]|mif1|msf1/.test(brands)) return "heic";
  }
  return "unknown";
}

export interface Removed {
  label: string;
  bytes: number;
}

export interface StripResult {
  bytes: Uint8Array<ArrayBuffer>;
  removed: Removed[];
  kept: string[];
}

function concat(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

const startsWith = (b: Uint8Array, text: string) => b.length >= text.length && ascii(b, 0, text.length) === text;

/** A tiny EXIF APP1 segment holding only the Orientation tag, so stripped photos aren't shown sideways. */
export function orientationSegment(orientation: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(36);
  const dv = new DataView(out.buffer);
  out[0] = 0xff;
  out[1] = 0xe1;
  dv.setUint16(2, 34);
  out.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4); // "Exif\0\0"
  out.set([0x4d, 0x4d, 0x00, 0x2a], 10); // big-endian TIFF header
  dv.setUint32(14, 8); // IFD0 right after the header
  dv.setUint16(18, 1); // one entry
  dv.setUint16(20, 0x0112); // Orientation
  dv.setUint16(22, 3); // SHORT
  dv.setUint32(24, 1);
  dv.setUint16(28, orientation);
  dv.setUint32(32, 0); // no next IFD
  return out;
}

/** Classify an APPn/COM segment: null keeps it, a string is the label of removed data. */
function jpegSegmentLabel(marker: number, payload: Uint8Array, keepIcc: boolean): string | null {
  if (marker === 0xe0) return startsWith(payload, "JFIF\0") ? null : startsWith(payload, "JFXX\0") ? "JFIF thumbnail" : "APP0 data";
  if (marker === 0xe1) {
    if (startsWith(payload, "Exif\0")) return "EXIF (camera, dates, GPS, thumbnail)";
    if (startsWith(payload, "http://ns.adobe.com/xap/1.0/")) return "XMP (editing history, ratings, descriptions)";
    if (startsWith(payload, "http://ns.adobe.com/xmp/extension/")) return "Extended XMP";
    return "APP1 data";
  }
  if (marker === 0xe2) {
    if (startsWith(payload, "ICC_PROFILE\0")) return keepIcc ? null : "ICC color profile";
    if (startsWith(payload, "MPF\0")) return "Multi-picture index (MPF)";
    if (startsWith(payload, "FPXR\0")) return "FlashPix data";
    return "APP2 data";
  }
  if (marker === 0xed) return startsWith(payload, "Photoshop 3.0") ? "Photoshop / IPTC (captions, keywords, credits)" : "APP13 data";
  // Adobe APP14 tells decoders how to convert colors (needed for CMYK files).
  if (marker === 0xee) return startsWith(payload, "Adobe") ? null : "APP14 data";
  if (marker >= 0xe3 && marker <= 0xef) return `APP${marker - 0xe0} data`;
  if (marker === 0xfe) return "Comment";
  return null;
}

/**
 * Remove EXIF, XMP, IPTC, comments, thumbnails and trailing data from a JPEG without touching the
 * compressed image data. Keeps the ICC profile when asked, and re-adds the orientation when it isn't 1.
 */
export function stripJpeg(src: Uint8Array, opts: { keepIcc: boolean; orientation?: number | null }): StripResult {
  if (src[0] !== 0xff || src[1] !== 0xd8) throw new Error("This doesn't look like a JPEG file.");
  const n = src.length;
  const parts: Uint8Array[] = [src.subarray(0, 2)];
  const removed: Removed[] = [];
  const kept = new Set<string>(["Image data"]);
  let insertAt = 1;
  let first = true;
  let i = 2;
  let ended = false;
  while (i < n) {
    if (src[i] !== 0xff) throw new Error("This JPEG looks damaged (unexpected data between segments).");
    let j = i;
    while (j + 1 < n && src[j + 1] === 0xff) j++; // fill bytes
    const marker = src[j + 1];
    if (marker === undefined) break;
    if (marker === 0xd9) {
      parts.push(src.subarray(j, j + 2));
      i = j + 2;
      ended = true;
      break;
    }
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      parts.push(src.subarray(j, j + 2));
      i = j + 2;
      continue;
    }
    if (j + 3 >= n) throw new Error("This JPEG looks damaged (it ends inside a segment).");
    const len = (src[j + 2] << 8) | src[j + 3];
    const end = j + 2 + len;
    if (len < 2 || end > n) throw new Error("This JPEG looks damaged (a segment runs past the end of the file).");
    if (marker === 0xda) {
      // Start of scan: copy the header and the compressed data up to the next real marker.
      let k = end;
      while (k < n) {
        if (src[k] === 0xff) {
          const m = src[k + 1];
          if (m === 0x00 || (m >= 0xd0 && m <= 0xd7)) {
            k += 2;
            continue;
          }
          if (m === 0xff) {
            k += 1;
            continue;
          }
          break;
        }
        k++;
      }
      parts.push(src.subarray(j, k));
      i = k;
      first = false;
      continue;
    }
    const label = jpegSegmentLabel(marker, src.subarray(j + 4, end), opts.keepIcc);
    if (label) {
      removed.push({ label, bytes: end - j });
    } else {
      parts.push(src.subarray(j, end));
      if (marker === 0xe0) {
        kept.add("JFIF header");
        if (first) insertAt = parts.length;
      } else if (marker === 0xe2) kept.add("ICC color profile");
      else if (marker === 0xee) kept.add("Adobe color marker");
    }
    first = false;
    i = end;
  }
  if (!ended) throw new Error("This JPEG is incomplete (no end-of-image marker).");
  if (n > i) removed.push({ label: "Data after the end of the image (extra previews, depth or HDR maps)", bytes: n - i });
  if (opts.orientation && opts.orientation > 1 && opts.orientation <= 8) {
    parts.splice(insertAt, 0, orientationSegment(opts.orientation));
    kept.add("Orientation (so the photo stays upright)");
  }
  return { bytes: concat(parts), removed, kept: [...kept] };
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** Chunks needed to show the image the same way (pixels, color, transparency, animation, physical size). */
const PNG_KEEP = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND", "gAMA", "cHRM", "sRGB", "iCCP", "sBIT", "cICP", "mDCV", "cLLI", "pHYs", "bKGD", "hIST", "acTL", "fcTL", "fdAT"]);
const PNG_LABELS: Record<string, string> = {
  tEXt: "Text",
  zTXt: "Compressed text",
  iTXt: "International text",
  eXIf: "EXIF",
  tIME: "Last-modified time",
};

function isPng(b: Uint8Array): boolean {
  return b.length >= 8 && PNG_SIGNATURE.every((x, i) => b[i] === x);
}

function* pngChunks(src: Uint8Array): Generator<{ type: string; start: number; end: number; data: Uint8Array }> {
  const dv = new DataView(src.buffer, src.byteOffset, src.byteLength);
  let i = 8;
  while (i + 12 <= src.length) {
    const len = dv.getUint32(i);
    const end = i + 12 + len;
    if (end > src.length) throw new Error("This PNG looks damaged (a chunk runs past the end of the file).");
    const type = ascii(src, i + 4, 4);
    yield { type, start: i, end, data: src.subarray(i + 8, i + 8 + len) };
    i = end;
    if (type === "IEND") return;
  }
}

const latin1 = (b: Uint8Array) => new TextDecoder("latin1").decode(b);
const utf8 = (b: Uint8Array) => new TextDecoder("utf-8").decode(b);

/** Keyword of a PNG text chunk (everything before the first zero byte). */
function textKeyword(data: Uint8Array): string {
  const z = data.indexOf(0);
  return latin1(data.subarray(0, z < 0 ? Math.min(79, data.length) : z));
}

/** Remove text, EXIF, XMP and time chunks (plus anything after IEND) from a PNG. Pixels are untouched. */
export function stripPng(src: Uint8Array): StripResult {
  if (!isPng(src)) throw new Error("This doesn't look like a PNG file.");
  const parts: Uint8Array[] = [src.subarray(0, 8)];
  const removed: Removed[] = [];
  const kept = new Set<string>(["Image data"]);
  let last = 8;
  for (const c of pngChunks(src)) {
    // Uppercase first letter = critical chunk; those must never be dropped.
    const critical = (src[c.start + 4] & 0x20) === 0;
    if (PNG_KEEP.has(c.type) || critical) {
      parts.push(src.subarray(c.start, c.end));
      if (c.type === "iCCP" || c.type === "sRGB" || c.type === "cICP") kept.add("Color profile");
      if (c.type === "acTL") kept.add("Animation");
    } else {
      const base = PNG_LABELS[c.type] ?? `${c.type} chunk`;
      const key = c.type === "tEXt" || c.type === "zTXt" || c.type === "iTXt" ? textKeyword(c.data) : "";
      removed.push({ label: key ? `${base}: ${key}` : base, bytes: c.end - c.start });
    }
    last = c.end;
  }
  if (src.length > last) removed.push({ label: "Data after the end of the image", bytes: src.length - last });
  return { bytes: concat(parts), removed, kept: [...kept] };
}

/** Remove EXIF and XMP chunks from a WebP (keeping the ICC profile and animation) and fix the header flags. */
export function stripWebp(src: Uint8Array): StripResult {
  if (src.length < 12 || ascii(src, 0, 4) !== "RIFF" || ascii(src, 8, 4) !== "WEBP") throw new Error("This doesn't look like a WebP file.");
  const dv = new DataView(src.buffer, src.byteOffset, src.byteLength);
  const parts: Uint8Array[] = [src.slice(0, 12)];
  const removed: Removed[] = [];
  const kept = new Set<string>(["Image data"]);
  const riffEnd = Math.min(src.length, 8 + dv.getUint32(4, true));
  let i = 12;
  while (i + 8 <= riffEnd) {
    const id = ascii(src, i, 4);
    const size = dv.getUint32(i + 4, true);
    const end = i + 8 + size + (size & 1);
    if (i + 8 + size > src.length) throw new Error("This WebP looks damaged (a chunk runs past the end of the file).");
    const chunk = src.slice(i, Math.min(end, src.length));
    if (id === "EXIF") removed.push({ label: "EXIF (camera, dates, GPS)", bytes: chunk.length });
    else if (id === "XMP ") removed.push({ label: "XMP", bytes: chunk.length });
    else {
      if (id === "VP8X") chunk[8] &= ~(0x08 | 0x04); // clear the EXIF and XMP flags
      if (id === "ICCP") kept.add("ICC color profile");
      if (id === "ANIM") kept.add("Animation");
      parts.push(chunk);
    }
    i = end;
  }
  const out = concat(parts);
  new DataView(out.buffer).setUint32(4, out.length - 8, true);
  if (src.length > riffEnd) removed.push({ label: "Data after the end of the image", bytes: src.length - riffEnd });
  return { bytes: out, removed, kept: [...kept] };
}

export interface PngText {
  keyword: string;
  text: string;
}

/** tEXt, zTXt and iTXt entries of a PNG (e.g. Software, Comment, or AI generation parameters). */
export function pngTextChunks(src: Uint8Array): PngText[] {
  if (!isPng(src)) return [];
  const out: PngText[] = [];
  try {
    for (const c of pngChunks(src)) {
      if (c.type !== "tEXt" && c.type !== "zTXt" && c.type !== "iTXt") continue;
      const z = c.data.indexOf(0);
      if (z < 0) continue;
      const keyword = latin1(c.data.subarray(0, z));
      try {
        if (c.type === "tEXt") out.push({ keyword, text: latin1(c.data.subarray(z + 1)) });
        else if (c.type === "zTXt") out.push({ keyword, text: latin1(unzlibSync(c.data.subarray(z + 2))) });
        else {
          const compressed = c.data[z + 1] === 1;
          const langEnd = c.data.indexOf(0, z + 3);
          const transEnd = langEnd < 0 ? -1 : c.data.indexOf(0, langEnd + 1);
          if (transEnd < 0) continue;
          const body = c.data.subarray(transEnd + 1);
          out.push({ keyword, text: utf8(compressed ? unzlibSync(body) : body) });
        }
      } catch {
        out.push({ keyword, text: "(compressed text that could not be read)" });
      }
    }
  } catch {
    // A damaged chunk list: return what was read so far.
  }
  return out;
}

/** Text of JPEG COM (comment) segments. */
export function jpegComments(src: Uint8Array): string[] {
  if (src[0] !== 0xff || src[1] !== 0xd8) return [];
  const out: string[] = [];
  let i = 2;
  while (i + 4 <= src.length && src[i] === 0xff) {
    const marker = src[i + 1];
    if (marker === 0xda || marker === 0xd9) break;
    if (marker === 0xff) {
      i++;
      continue;
    }
    const len = (src[i + 2] << 8) | src[i + 3];
    if (len < 2) break;
    if (marker === 0xfe) out.push(utf8(src.subarray(i + 4, Math.min(src.length, i + 2 + len))).replace(/\0+$/, ""));
    i += 2 + len;
  }
  return out;
}

/** EXIF (as TIFF bytes, ready for an EXIF parser) and XMP text stored in a WebP's RIFF chunks. */
export function webpMetadata(src: Uint8Array): { exif: Uint8Array | null; xmp: string | null } {
  const result: { exif: Uint8Array | null; xmp: string | null } = { exif: null, xmp: null };
  if (src.length < 12 || ascii(src, 0, 4) !== "RIFF" || ascii(src, 8, 4) !== "WEBP") return result;
  const dv = new DataView(src.buffer, src.byteOffset, src.byteLength);
  let i = 12;
  while (i + 8 <= src.length) {
    const id = ascii(src, i, 4);
    const size = dv.getUint32(i + 4, true);
    const data = src.subarray(i + 8, Math.min(src.length, i + 8 + size));
    if (id === "EXIF") result.exif = startsWith(data, "Exif\0\0") ? data.subarray(6) : data;
    if (id === "XMP ") result.xmp = utf8(data);
    i += 8 + size + (size & 1);
  }
  return result;
}
