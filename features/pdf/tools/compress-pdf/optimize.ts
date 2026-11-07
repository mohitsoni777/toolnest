/** pdf-lib based optimizations for Compress PDF. */
import type { PDFDict as Dict, PDFDocument, PDFRawStream as RawStream } from "pdf-lib";
import { getPdfLib } from "@/lib/pdf";
import { removeUnusedObjects } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { fitWithin, planImage, samplesToRgba, unpredictPng, type ImageInfo } from "./logic";

/** Re-encoders for image pixels. The browser version uses canvas; tests use a fake. */
export interface ImageCodec {
  /** Re-encode JPEG bytes as a JPEG of width×height at `quality` (0–1). */
  fromJpeg(bytes: Uint8Array, srcW: number, srcH: number, width: number, height: number, quality: number): Promise<Uint8Array>;
  /** Encode RGBA pixels (srcW×srcH) as a JPEG of width×height. */
  fromRgba(rgba: Uint8ClampedArray, srcW: number, srcH: number, width: number, height: number, quality: number): Promise<Uint8Array>;
}

/** Flate-compress streams that are stored uncompressed (XMP metadata is left readable). */
export async function compressPlainStreams(doc: PDFDocument): Promise<number> {
  const { PDFRawStream, PDFName } = await getPdfLib();
  const { zlibSync } = await import("fflate");
  let count = 0;
  for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const dict = obj.dict;
    if (dict.get(PDFName.of("Filter"))) continue;
    if (dict.lookup(PDFName.of("Type")) === PDFName.of("Metadata")) continue;
    if (obj.contents.length < 256) continue;
    const packed = zlibSync(obj.contents, { level: 9 });
    if (packed.length >= obj.contents.length * 0.95) continue;
    dict.set(PDFName.of("Filter"), PDFName.of("FlateDecode"));
    dict.delete(PDFName.of("DecodeParms"));
    doc.context.assign(ref, PDFRawStream.of(dict, packed));
    count++;
  }
  return count;
}

/** Lossless clean-up: drop unreachable objects and compress plain streams. */
export async function losslessOptimize(doc: PDFDocument): Promise<{ removed: number; compressed: number }> {
  const removed = await removeUnusedObjects(doc);
  const compressed = await compressPlainStreams(doc);
  return { removed, compressed };
}

type Lib = Awaited<ReturnType<typeof getPdfLib>>;

function readImageInfo(lib: Lib, stream: RawStream): (ImageInfo & { predictorColumns: number; predictorColors: number; predictorBpc: number }) | null {
  const { PDFName, PDFNumber, PDFArray, PDFDict, PDFRawStream, PDFBool } = lib;
  const d = stream.dict;
  if (d.lookup(PDFName.of("Subtype")) !== PDFName.of("Image")) return null;
  const numIn = (dict: Dict, k: string) => {
    const v = dict.lookup(PDFName.of(k));
    return v instanceof PDFNumber ? v.asNumber() : null;
  };
  const filter = d.lookup(PDFName.of("Filter"));
  const filters = filter instanceof PDFName ? [filter.decodeText()] : filter instanceof PDFArray ? filter.asArray().map((f) => (f instanceof PDFName ? f.decodeText() : "?")) : [];
  let parms = d.lookup(PDFName.of("DecodeParms"));
  if (parms instanceof PDFArray) parms = parms.lookup(0);
  const parmDict = parms instanceof PDFDict ? parms : null;
  let colorSpace: string | null = null;
  const cs = d.lookup(PDFName.of("ColorSpace"));
  if (cs instanceof PDFName) colorSpace = cs.decodeText();
  else if (cs instanceof PDFArray && cs.size() > 0) {
    const fam = cs.lookup(0);
    const name = fam instanceof PDFName ? fam.decodeText() : "";
    if (name === "ICCBased") {
      const icc = cs.lookup(1);
      const n = icc instanceof PDFRawStream ? icc.dict.lookup(PDFName.of("N")) : null;
      colorSpace = n instanceof PDFNumber ? `ICCBased:${n.asNumber()}` : null;
    } else if (name === "CalRGB" || name === "CalGray") colorSpace = name;
  }
  const smask = d.lookup(PDFName.of("SMask"));
  return {
    width: numIn(d, "Width") ?? 0,
    height: numIn(d, "Height") ?? 0,
    bpc: numIn(d, "BitsPerComponent"),
    filters,
    colorSpace,
    predictor: parmDict ? (numIn(parmDict, "Predictor") ?? 1) : 1,
    predictorColumns: parmDict ? (numIn(parmDict, "Columns") ?? 1) : 1,
    predictorColors: parmDict ? (numIn(parmDict, "Colors") ?? 1) : 1,
    predictorBpc: parmDict ? (numIn(parmDict, "BitsPerComponent") ?? 8) : 8,
    imageMask: d.lookup(PDFName.of("ImageMask")) === PDFBool.True,
    hasMask: Boolean(d.get(PDFName.of("Mask"))),
    hasDecode: Boolean(d.get(PDFName.of("Decode"))),
    hasSMask: smask instanceof PDFRawStream,
    smaskMatte: smask instanceof PDFRawStream && Boolean(smask.dict.get(PDFName.of("Matte"))),
    byteLength: stream.contents.length,
  };
}

export interface RecompressResult {
  images: number;
  recompressed: number;
  bytesSaved: number;
}

/**
 * Re-encode embedded photos as JPEG at `quality` (0–1), shrinking any whose
 * longest side exceeds `maxPx`. Images are only replaced when that saves at
 * least 10%; masks, CMYK, indexed and unusual images are left untouched.
 */
export async function recompressImages(
  doc: PDFDocument,
  codec: ImageCodec,
  opts: { quality: number; maxPx: number; signal?: AbortSignal; onProgress?: (done: number, total: number) => void },
): Promise<RecompressResult> {
  const lib = await getPdfLib();
  const { PDFRawStream, PDFName, PDFNumber } = lib;
  const { unzlibSync } = await import("fflate");
  const ctx = doc.context;
  const images: { ref: Parameters<typeof ctx.assign>[0]; stream: RawStream; info: NonNullable<ReturnType<typeof readImageInfo>> }[] = [];
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const info = readImageInfo(lib, obj);
    if (info) images.push({ ref, stream: obj, info });
  }
  let recompressed = 0;
  let bytesSaved = 0;
  for (let k = 0; k < images.length; k++) {
    if (opts.signal?.aborted) throw new Error("Cancelled.");
    opts.onProgress?.(k, images.length);
    const { ref, stream, info } = images[k];
    const plan = planImage(info, opts.maxPx);
    if (plan.action === "skip") continue;
    const target = plan.resize ? fitWithin(info.width, info.height, opts.maxPx) : { width: info.width, height: info.height };
    let jpeg: Uint8Array;
    try {
      if (plan.source === "jpeg") {
        jpeg = await codec.fromJpeg(stream.contents, info.width, info.height, target.width, target.height, opts.quality);
      } else {
        let samples: Uint8Array = unzlibSync(stream.contents);
        if (plan.predictor >= 10) {
          if (info.predictorColumns !== info.width || info.predictorColors !== plan.colors || info.predictorBpc !== 8) continue;
          samples = unpredictPng(samples, info.width, plan.colors, 8);
        }
        const rgba = samplesToRgba(samples, info.width, info.height, plan.colors);
        jpeg = await codec.fromRgba(rgba, info.width, info.height, target.width, target.height, opts.quality);
      }
    } catch {
      continue;
    }
    if (jpeg.length >= stream.contents.length * 0.9) continue;
    const dict = ctx.obj({});
    for (const [key, value] of stream.dict.entries()) dict.set(key, value);
    dict.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
    dict.delete(PDFName.of("DecodeParms"));
    dict.delete(PDFName.of("Length"));
    dict.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
    dict.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
    dict.set(PDFName.of("Width"), PDFNumber.of(target.width));
    dict.set(PDFName.of("Height"), PDFNumber.of(target.height));
    ctx.assign(ref, PDFRawStream.of(dict, jpeg));
    recompressed++;
    bytesSaved += stream.contents.length - jpeg.length;
  }
  opts.onProgress?.(images.length, images.length);
  return { images: images.length, recompressed, bytesSaved };
}
