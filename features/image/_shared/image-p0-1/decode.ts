/** Browser-only image decoding for the image-p0-1 tools. Call from handlers and effects. */
import { loadImage } from "@/lib/files";
import { context2d, createCanvas, type Picture } from "./canvas";
import { inputFormatLabel, isHeicFile, isTiffFile, svgWithSize } from "./formats";

export interface Decoded extends Picture {
  image: HTMLImageElement | HTMLCanvasElement;
  /** How the file was decoded: natively, or with the HEIC / TIFF converters, or after sizing an SVG. */
  via: "browser" | "heic" | "tiff" | "svg";
}

/** Dropzone accept list: everything the browser can decode, plus HEIC/HEIF and TIFF via converters. */
export const IMAGE_ACCEPT = "image/*,.heic,.heif,.tif,.tiff,.avif,.jfif,.ico,.bmp,.svg";

export const IMAGE_HINT = "JPG, PNG, WebP, AVIF, GIF, BMP, SVG, HEIC or TIFF. You can also paste an image.";

const isSvg = (f: File) => f.type === "image/svg+xml" || /\.svg$/i.test(f.name);

async function decodeHeic(file: File): Promise<Decoded> {
  let blob: Blob;
  try {
    const heic2any = (await import("heic2any")).default;
    const out = await heic2any({ blob: file, toType: "image/png" });
    blob = Array.isArray(out) ? out[0] : out;
  } catch {
    throw new Error("This HEIC/HEIF photo could not be decoded. It may use a variant the built-in converter doesn't support.");
  }
  const img = await loadImage(blob);
  return { image: img, width: img.naturalWidth, height: img.naturalHeight, via: "heic" };
}

async function decodeTiff(file: File): Promise<Decoded> {
  try {
    const mod = await import("utif2");
    const UTIF = (mod as unknown as { default?: typeof mod }).default ?? mod;
    const buf = await file.arrayBuffer();
    const ifds = UTIF.decode(buf);
    // First full-resolution page: skip reduced-size previews (NewSubfileType bit 0).
    const page =
      ifds.find((d) => {
        const sub = d.t254;
        return !(Array.isArray(sub) ? Number(sub[0]) & 1 : 0);
      }) ?? ifds[0];
    if (!page) throw new Error("no pages");
    UTIF.decodeImage(buf, page);
    const rgba = UTIF.toRGBA8(page);
    const canvas = createCanvas(page.width, page.height);
    const ctx = context2d(canvas);
    const data = ctx.createImageData(page.width, page.height);
    data.data.set(rgba.subarray(0, data.data.length));
    ctx.putImageData(data, 0, 0);
    return { image: canvas, width: page.width, height: page.height, via: "tiff" };
  } catch (e) {
    if (e instanceof Error && /16,384|too many pixels/.test(e.message)) throw e;
    throw new Error("This TIFF file could not be decoded. Very large, layered or unusual TIFF files may not be supported.");
  }
}

/**
 * Decode an image file. Uses the browser's own decoder first (which also applies EXIF rotation),
 * then falls back to HEIC/HEIF and TIFF converters, and gives size-less SVGs a pixel size.
 */
export async function decodeImage(file: File): Promise<Decoded> {
  let nativeError: unknown = null;
  try {
    const img = await loadImage(file);
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      return { image: img, width: img.naturalWidth, height: img.naturalHeight, via: "browser" };
    }
  } catch (e) {
    nativeError = e;
  }
  if (isSvg(file)) {
    const fixed = svgWithSize(await file.text());
    if (fixed) {
      const img = await loadImage(new Blob([fixed], { type: "image/svg+xml" }));
      if (img.naturalWidth > 0 && img.naturalHeight > 0) return { image: img, width: img.naturalWidth, height: img.naturalHeight, via: "svg" };
    }
    throw new Error("This SVG could not be drawn. It may be invalid or reference external files.");
  }
  if (isHeicFile(file.type, file.name)) return decodeHeic(file);
  if (isTiffFile(file.type, file.name)) return decodeTiff(file);
  if (nativeError instanceof Error) throw nativeError;
  throw new Error("This image could not be opened. It may be damaged or in a format your browser can't read.");
}

/** "JPG · 4032 × 3024" for file lists. HEIC/TIFF only get their format, since decoding them is slow. */
export async function describeImageFile(file: File): Promise<string | null> {
  const label = inputFormatLabel(file.type, file.name);
  if (isHeicFile(file.type, file.name) || isTiffFile(file.type, file.name)) return label;
  try {
    const img = await loadImage(file);
    return img.naturalWidth ? `${label} · ${img.naturalWidth} × ${img.naturalHeight}` : label;
  } catch {
    return `${label} · can't be read by this browser`;
  }
}
