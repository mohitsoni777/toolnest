/** Draws page numbers onto a pdf-lib document. */
import type { PDFDocument, PDFFont } from "pdf-lib";
import { alignedCenter, hexToRgb01, mmToPt } from "@/features/pdf/_shared/pdf-p0-1/geometry";
import { embedFontChoice, fontCoverageError, type FontChoice } from "@/features/pdf/_shared/pdf-p0-1/fonts";
import { drawTextAt, pageFrame, textBoxHeight } from "@/features/pdf/_shared/pdf-p0-1/stamp";
import { numberingPlan, renderLabel, resolveAlign, templateFor, templateProblem, type Align, type NumberFormat, type NumberStyle } from "./logic";

export interface NumberSettings {
  position: "top" | "bottom";
  align: Align;
  format: NumberFormat;
  template: string;
  style: NumberStyle;
  start: number;
  pages: string;
  font: FontChoice;
  size: number;
  color: string;
  marginMm: number;
  background: boolean;
}

export const DEFAULT_SETTINGS: NumberSettings = {
  position: "bottom",
  align: "center",
  format: "page-n-of-total",
  template: "Page {n} of {total}",
  style: "arabic",
  start: 1,
  pages: "",
  font: "Helvetica",
  size: 11,
  color: "#333333",
  marginMm: 12,
  background: false,
};

/** First problem with the settings, or null. */
export function settingsProblem(s: NumberSettings, total: number): string | null {
  const t = templateProblem(templateFor(s.format, s.template));
  if (t) return t;
  if (!(s.size >= 4 && s.size <= 96)) return "Use a font size between 4 and 96 pt.";
  if (!(s.marginMm >= 0 && s.marginMm <= 100)) return "Use a margin between 0 and 100 mm.";
  try {
    numberingPlan(total, s.pages, s.start);
  } catch (e) {
    return e instanceof Error ? e.message : "Check the page range.";
  }
  return null;
}

/**
 * Number the pages of `doc`. `only` limits drawing to one page index (used by
 * the live preview, where `doc` holds a single copied page standing in for page `only`).
 */
export async function stampPageNumbers(
  doc: PDFDocument,
  s: NumberSettings,
  opts: { customFont?: Uint8Array | null; totalPages: number; previewIndex?: number },
): Promise<number> {
  const plan = numberingPlan(opts.totalPages, s.pages, s.start);
  const template = templateFor(s.format, s.template);
  const sampleText = renderLabel(template, plan.last, plan.last, s.style);
  const coverage = fontCoverageError(sampleText + template, s.font);
  if (coverage) throw new Error(coverage);
  const font: PDFFont = await embedFontChoice(doc, s.font, opts.customFont);
  const color = hexToRgb01(s.color);
  const margin = mmToPt(s.marginMm);
  let drawn = 0;
  for (const item of plan.items) {
    if (opts.previewIndex !== undefined && item.index !== opts.previewIndex) continue;
    const page = doc.getPage(opts.previewIndex !== undefined ? 0 : item.index);
    const frame = pageFrame(page);
    const text = renderLabel(template, item.n, plan.last, s.style);
    const w = font.widthOfTextAtSize(text, s.size);
    const h = textBoxHeight(font, s.size);
    const ha = resolveAlign(s.align, item.index + 1);
    const c = alignedCenter(frame.width, frame.height, w, h, ha, s.position, margin, margin);
    await drawTextAt(page, frame, {
      text,
      font,
      size: s.size,
      color,
      cx: c.x,
      cy: c.y,
      background: s.background ? { color: [1, 1, 1], padding: Math.max(2, s.size * 0.3) } : null,
    });
    drawn++;
  }
  return drawn;
}
