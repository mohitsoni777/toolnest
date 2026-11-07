/**
 * pdf-lib helpers for the PDF page tools: loading with friendly errors,
 * saving, removing unused objects and in-place page operations.
 * pdf-lib is loaded on demand; call these from handlers or effects only.
 */
import type { PDFDocument, PDFPage } from "pdf-lib";
import { getPdfLib } from "@/lib/pdf";
import { baseName, sanitizeFilename } from "@/lib/files";
import { intersectBoxes, normRotation, visualRectToPdfBox, visualSize, type Box, type Rotation } from "./geometry";

export const ENCRYPTED_MESSAGE =
  "This PDF is encrypted (it has an open password or permission restrictions), so it can't be edited here. Remove the protection with Unlock PDF first, then try again.";

export class PdfLoadError extends Error {
  readonly code: "encrypted" | "invalid";
  constructor(message: string, code: "encrypted" | "invalid") {
    super(message);
    this.code = code;
  }
}

/** Load a PDF for editing with pdf-lib. Throws PdfLoadError for damaged or encrypted files. */
export async function loadEditablePdf(data: ArrayBuffer | Uint8Array, opts: { updateMetadata?: boolean } = {}): Promise<PDFDocument> {
  const { PDFDocument } = await getPdfLib();
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(data, { ignoreEncryption: true, updateMetadata: opts.updateMetadata ?? true });
  } catch {
    throw new PdfLoadError("This file could not be read as a PDF. It may be damaged or not a PDF.", "invalid");
  }
  if (doc.isEncrypted) throw new PdfLoadError(ENCRYPTED_MESSAGE, "encrypted");
  if (doc.getPageCount() === 0) throw new PdfLoadError("This PDF has no pages.", "invalid");
  return doc;
}

/** Serialize with object streams (smaller files). */
export async function savePdf(doc: PDFDocument, opts: { objectStreams?: boolean } = {}): Promise<Uint8Array> {
  return doc.save({ useObjectStreams: opts.objectStreams ?? true });
}

/** Bytes -> application/pdf Blob (copied into a fresh buffer so any view works). */
export function pdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: "application/pdf" });
}

/** "Report.pdf" + "-rotated" -> "Report-rotated.pdf". */
export function outputName(original: string, suffix: string, ext = "pdf"): string {
  const base = sanitizeFilename(baseName(original || "document")) || "document";
  return `${base}${suffix}.${ext}`;
}

function normBox(b: Box): Box {
  let { x, y, width, height } = b;
  if (width < 0) {
    x += width;
    width = -width;
  }
  if (height < 0) {
    y += height;
    height = -height;
  }
  return { x, y, width, height };
}

/** The visible page area in PDF user space: CropBox clipped to MediaBox. */
export function pageBox(page: PDFPage): Box {
  const media = normBox(page.getMediaBox());
  const crop = normBox(page.getCropBox());
  return intersectBoxes(crop, media) ?? media;
}

export function pageRotation(page: PDFPage): Rotation {
  return normRotation(page.getRotation().angle);
}

/** Size as a reader shows it (after /Rotate), in points. */
export function visualPageSize(page: PDFPage): { width: number; height: number } {
  return visualSize(pageBox(page), pageRotation(page));
}

/** Add `delta` degrees (a multiple of 90, clockwise like readers) to a page's rotation. */
export async function rotatePageBy(page: PDFPage, delta: number): Promise<void> {
  const { degrees } = await getPdfLib();
  page.setRotation(degrees(normRotation(page.getRotation().angle + delta)));
}

/**
 * Crop a page to a rectangle given in visual coordinates (points from the
 * visual bottom-left). Sets the CropBox and, when `mediaBox` is true, the
 * MediaBox too; trim/bleed/art boxes are clipped to the new area.
 */
export function cropPageToVisualRect(page: PDFPage, rect: Box, opts: { mediaBox: boolean }): Box {
  const box = pageBox(page);
  const target = visualRectToPdfBox(rect, box, pageRotation(page));
  const clipped = intersectBoxes(target, box);
  if (!clipped) throw new Error("The crop area is outside the page.");
  const { x, y, width, height } = clipped;
  page.setCropBox(x, y, width, height);
  if (opts.mediaBox) page.setMediaBox(x, y, width, height);
  const fit = (get: () => Box, set: (x: number, y: number, w: number, h: number) => void, has: boolean) => {
    if (!has) return;
    const b = intersectBoxes(normBox(get()), clipped) ?? clipped;
    set(b.x, b.y, b.width, b.height);
  };
  const node = page.node;
  fit(() => page.getTrimBox(), (a, b, c, d) => page.setTrimBox(a, b, c, d), Boolean(node.TrimBox()));
  fit(() => page.getBleedBox(), (a, b, c, d) => page.setBleedBox(a, b, c, d), Boolean(node.BleedBox()));
  fit(() => page.getArtBox(), (a, b, c, d) => page.setArtBox(a, b, c, d), Boolean(node.ArtBox()));
  return clipped;
}

/** Copy title, author, subject, keywords, creator and language from one document to another. */
export async function copyDocInfo(src: PDFDocument, dst: PDFDocument): Promise<void> {
  const { PDFName } = await getPdfLib();
  const title = src.getTitle();
  const author = src.getAuthor();
  const subject = src.getSubject();
  const keywords = src.getKeywords();
  const creator = src.getCreator();
  if (title) dst.setTitle(title);
  if (author) dst.setAuthor(author);
  if (subject) dst.setSubject(subject);
  if (keywords) dst.setKeywords([keywords]);
  if (creator) dst.setCreator(creator);
  const lang = src.catalog.lookup(PDFName.of("Lang"));
  if (lang) dst.catalog.set(PDFName.of("Lang"), lang);
}

/** New document with copies of the given 0-based pages (duplicates allowed), keeping basic document info. */
export async function copyPagesToNewDoc(src: PDFDocument, indices: number[]): Promise<PDFDocument> {
  const { PDFDocument } = await getPdfLib();
  const out = await PDFDocument.create();
  const copies = await out.copyPages(src, indices);
  copies.forEach((p) => out.addPage(p));
  await copyDocInfo(src, out);
  return out;
}

/** Remove pages in place (keeps bookmarks, forms and metadata of the rest). */
export function deletePagesInPlace(doc: PDFDocument, indices: Iterable<number>): void {
  const sorted = [...new Set(indices)].sort((a, b) => b - a);
  if (sorted.length >= doc.getPageCount()) throw new Error("You can't remove every page. Keep at least one.");
  for (const i of sorted) doc.removePage(i);
}

/**
 * Put the pages in a new order (a permutation of 0..n-1) in place. Inherited
 * page attributes are copied onto each page first, then the page tree is
 * rebuilt flat, so nothing that pages inherited from the tree is lost.
 * Call this last, right before saving: pdf-lib's own page list is not refreshed.
 */
export async function reorderPagesInPlace(doc: PDFDocument, order: number[]): Promise<void> {
  const { PDFName, PDFNumber, PDFRef } = await getPdfLib();
  const pages = doc.getPages();
  const n = pages.length;
  if (order.length !== n || new Set(order).size !== n || order.some((i) => i < 0 || i >= n || !Number.isInteger(i))) {
    throw new Error("The new page order must use every page exactly once.");
  }
  for (const p of pages) {
    for (const key of ["Resources", "MediaBox", "CropBox", "Rotate"]) {
      const name = PDFName.of(key);
      if (!p.node.get(name)) {
        const inherited = p.node.getInheritableAttribute(name);
        if (inherited) p.node.set(name, inherited);
      }
    }
  }
  const rootRef = doc.catalog.get(PDFName.of("Pages"));
  if (!(rootRef instanceof PDFRef)) throw new Error("This PDF's page tree is not in a format that can be reordered.");
  const root = doc.catalog.Pages();
  const kids = doc.context.obj(order.map((i) => pages[i].ref));
  root.set(PDFName.of("Kids"), kids);
  root.set(PDFName.of("Count"), PDFNumber.of(n));
  for (const p of pages) p.node.setParent(rootRef);
}

/** Anything usable on the right of `instanceof` (classes with private constructors included). */
type ClassLike = { [Symbol.hasInstance](value: unknown): boolean };
/** The object classes needed to walk a document; pdf-lib and @cantoo/pdf-lib both provide them. */
export interface PdfObjectClasses {
  PDFRef: ClassLike;
  PDFDict: ClassLike;
  PDFArray: ClassLike;
  PDFStream: ClassLike;
}

interface WalkableDict {
  entries(): [unknown, unknown][];
}
interface WalkableArray {
  asArray(): unknown[];
}
interface WalkableStream {
  dict: unknown;
}
interface WalkableContext {
  trailerInfo: { Root?: unknown; Info?: unknown; Encrypt?: unknown };
  lookup(ref: unknown): unknown;
  enumerateIndirectObjects(): [unknown, unknown][];
  delete(ref: unknown): boolean;
}

/**
 * Delete every indirect object that can't be reached from the document
 * catalog, info dictionary or encryption dictionary: leftovers of removed
 * pages, old incremental-update revisions, unused fonts and images.
 * Returns the number of objects removed.
 */
export function removeUnusedObjectsWith(lib: PdfObjectClasses, context: unknown): number {
  const ctx = context as WalkableContext;
  const seen = new Set<unknown>();
  const stack: unknown[] = [ctx.trailerInfo.Root, ctx.trailerInfo.Info, ctx.trailerInfo.Encrypt].filter(Boolean);
  while (stack.length) {
    const o = stack.pop();
    if (o instanceof lib.PDFRef) {
      if (seen.has(o)) continue;
      seen.add(o);
      const v = ctx.lookup(o);
      if (v !== undefined) stack.push(v);
    } else if (o instanceof lib.PDFDict) {
      for (const [, v] of (o as unknown as WalkableDict).entries()) stack.push(v);
    } else if (o instanceof lib.PDFArray) {
      for (const v of (o as unknown as WalkableArray).asArray()) stack.push(v);
    } else if (o instanceof lib.PDFStream) {
      stack.push((o as unknown as WalkableStream).dict);
    }
  }
  let removed = 0;
  for (const [ref] of ctx.enumerateIndirectObjects()) {
    if (!seen.has(ref)) {
      ctx.delete(ref);
      removed++;
    }
  }
  return removed;
}

/** pdf-lib version of removeUnusedObjectsWith. Flushes pending fonts/images first. */
export async function removeUnusedObjects(doc: PDFDocument): Promise<number> {
  const lib = await getPdfLib();
  await doc.flush();
  return removeUnusedObjectsWith(lib, doc.context);
}
