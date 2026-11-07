/** Draws a text or image watermark onto pdf-lib pages. */
import type { PDFDocument, PDFFont, PDFImage } from "pdf-lib";
import { hexToRgb01, mmToPt } from "@/features/pdf/_shared/pdf-p0-1/geometry";
import { embedFontChoice, fontCoverageError, type FontChoice } from "@/features/pdf/_shared/pdf-p0-1/fonts";
import { parsePageSelection } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { drawImageAt, drawTextAt, pageFrame, sendDrawingToBack, textBoxHeight } from "@/features/pdf/_shared/pdf-p0-1/stamp";
import { fitFontSize, watermarkCenters, watermarkProblem, type WatermarkPosition } from "./logic";

export interface WatermarkImage {
  name: string;
  bytes: Uint8Array;
  format: "png" | "jpg";
  width: number;
  height: number;
  /** Shown in the picker. */
  preview?: Blob;
}

export interface WatermarkSettings {
  kind: "text" | "image";
  text: string;
  font: FontChoice;
  color: string;
  /** Width of one watermark as % of the page width. */
  sizePct: number;
  opacity: number;
  /** Visual rotation, degrees counter-clockwise. */
  angle: number;
  position: WatermarkPosition;
  /** Tile gap as % of the watermark size. */
  spacingPct: number;
  marginMm: number;
  layer: "over" | "under";
  pages: string;
}

export const DEFAULT_WATERMARK: WatermarkSettings = {
  kind: "text",
  text: "CONFIDENTIAL",
  font: "Helvetica-Bold",
  color: "#dc2626",
  sizePct: 60,
  opacity: 25,
  angle: 45,
  position: "center",
  spacingPct: 60,
  marginMm: 10,
  layer: "over",
  pages: "",
};

export function settingsProblem(s: WatermarkSettings, image: WatermarkImage | null, total: number): string | null {
  const p = watermarkProblem({ kind: s.kind, text: s.text, hasImage: Boolean(image), sizePct: s.sizePct, opacity: s.opacity });
  if (p) return p;
  if (!Number.isFinite(s.angle)) return "Enter a rotation angle.";
  if (s.kind === "text") {
    const cov = fontCoverageError(s.text, s.font);
    if (cov) return cov;
  }
  try {
    if (s.pages.trim() && parsePageSelection(s.pages, total).length === 0) return "Choose at least one page.";
  } catch (e) {
    return e instanceof Error ? e.message : "Check the page range.";
  }
  return null;
}

/**
 * Watermark the pages of `doc`. With `previewIndex`, `doc` holds a single copy
 * of that page and only it is drawn (live preview).
 */
export async function stampWatermark(
  doc: PDFDocument,
  s: WatermarkSettings,
  opts: { image?: WatermarkImage | null; customFont?: Uint8Array | null; totalPages: number; previewIndex?: number },
): Promise<number> {
  const problem = settingsProblem(s, opts.image ?? null, opts.totalPages);
  if (problem) throw new Error(problem);
  const targets = s.pages.trim() ? parsePageSelection(s.pages, opts.totalPages).map((p) => p - 1) : Array.from({ length: opts.totalPages }, (_, i) => i);
  const pages = opts.previewIndex !== undefined ? (targets.includes(opts.previewIndex) ? [0] : []) : targets;
  if (pages.length === 0) return 0;

  let font: PDFFont | null = null;
  let image: PDFImage | null = null;
  if (s.kind === "text") font = await embedFontChoice(doc, s.font, opts.customFont);
  else if (opts.image) image = opts.image.format === "png" ? await doc.embedPng(opts.image.bytes) : await doc.embedJpg(opts.image.bytes);

  const color = hexToRgb01(s.color);
  const opacity = s.opacity / 100;
  const margin = mmToPt(s.marginMm);
  for (const index of pages) {
    const page = doc.getPage(index);
    const frame = pageFrame(page);
    const targetW = (frame.width * s.sizePct) / 100;
    if (font) {
      const size = fitFontSize(font.widthOfTextAtSize(s.text, 1), frame.width, s.sizePct / 100);
      const w = font.widthOfTextAtSize(s.text, size);
      const h = textBoxHeight(font, size);
      for (const c of watermarkCenters(s.position, frame.width, frame.height, w, h, s.angle, margin, s.spacingPct / 100)) {
        await drawTextAt(page, frame, { text: s.text, font, size, color, opacity, angle: s.angle, cx: c.x, cy: c.y });
      }
    } else if (image && opts.image) {
      const w = targetW;
      const h = (targetW * opts.image.height) / opts.image.width;
      for (const c of watermarkCenters(s.position, frame.width, frame.height, w, h, s.angle, margin, s.spacingPct / 100)) {
        await drawImageAt(page, frame, { image, width: w, height: h, opacity, angle: s.angle, cx: c.x, cy: c.y });
      }
    }
    if (s.layer === "under") await sendDrawingToBack(page);
  }
  return pages.length;
}
