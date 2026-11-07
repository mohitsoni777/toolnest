/** Reads and removes PDF metadata with pdf-lib (loaded on demand). */
import type { PDFObject } from "pdf-lib";
import { getPdfLib } from "@/lib/pdf";
import { loadEditablePdf, removeUnusedObjects, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import type { CleanPlan } from "./logic";

export interface MetadataScan {
  fields: { key: string; value: string }[];
  xmpBytes: number;
  pieceInfo: number;
  pageMetadata: number;
  thumbnails: number;
}

async function valueText(o: PDFObject | undefined): Promise<string> {
  const { PDFString, PDFHexString, PDFName, PDFNumber, PDFBool } = await getPdfLib();
  if (o instanceof PDFString || o instanceof PDFHexString) return o.decodeText();
  if (o instanceof PDFName) return o.decodeText();
  if (o instanceof PDFNumber) return String(o.asNumber());
  if (o instanceof PDFBool) return String(o.asBoolean());
  return o ? o.toString() : "";
}

/** Everything that counts as metadata in this file. */
export async function scanMetadata(bytes: Uint8Array): Promise<MetadataScan> {
  const { PDFDict, PDFName, PDFRawStream } = await getPdfLib();
  const doc = await loadEditablePdf(bytes, { updateMetadata: false });
  const ctx = doc.context;
  const fields: { key: string; value: string }[] = [];
  const info = ctx.lookup(ctx.trailerInfo.Info);
  if (info instanceof PDFDict) {
    for (const [k, v] of info.entries()) fields.push({ key: k.decodeText(), value: await valueText(ctx.lookup(v) ?? v) });
  }
  const xmp = doc.catalog.lookup(PDFName.of("Metadata"));
  let pieceInfo = doc.catalog.get(PDFName.of("PieceInfo")) ? 1 : 0;
  let pageMetadata = 0;
  let thumbnails = 0;
  for (const p of doc.getPages()) {
    if (p.node.get(PDFName.of("PieceInfo"))) pieceInfo++;
    if (p.node.get(PDFName.of("Metadata"))) pageMetadata++;
    if (p.node.get(PDFName.of("Thumb"))) thumbnails++;
  }
  return { fields, xmpBytes: xmp instanceof PDFRawStream ? xmp.contents.length : 0, pieceInfo, pageMetadata, thumbnails };
}

/** Apply a cleaning plan and return the new PDF bytes. */
export async function cleanMetadata(bytes: Uint8Array, plan: CleanPlan): Promise<Uint8Array> {
  const { PDFDict, PDFName, PDFHexString } = await getPdfLib();
  const doc = await loadEditablePdf(bytes, { updateMetadata: false });
  const ctx = doc.context;
  let info = ctx.lookup(ctx.trailerInfo.Info);
  if (!(info instanceof PDFDict) && Object.keys(plan.setValues).length) {
    info = ctx.obj({});
    ctx.trailerInfo.Info = ctx.register(info);
  }
  if (info instanceof PDFDict) {
    for (const k of plan.removeKeys) info.delete(PDFName.of(k));
    for (const [k, v] of Object.entries(plan.setValues)) info.set(PDFName.of(k), PDFHexString.fromText(v));
    if (info.keys().length === 0) ctx.trailerInfo.Info = undefined;
  }
  const pages = doc.getPages();
  if (plan.removeXmp) {
    doc.catalog.delete(PDFName.of("Metadata"));
    for (const p of pages) p.node.delete(PDFName.of("Metadata"));
  }
  if (plan.removePieceInfo) {
    doc.catalog.delete(PDFName.of("PieceInfo"));
    for (const p of pages) p.node.delete(PDFName.of("PieceInfo"));
  }
  if (plan.removeThumbnails) for (const p of pages) p.node.delete(PDFName.of("Thumb"));
  await removeUnusedObjects(doc);
  return savePdf(doc);
}
