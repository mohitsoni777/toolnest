/**
 * PDF helpers. pdf.js renders and reads PDFs; pdf-lib creates and edits them.
 * Both are loaded on demand. Call these from event handlers or effects only.
 */
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

const VENDOR = "/vendor/pdfjs";

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

export function getPdfjs(): Promise<typeof import("pdfjs-dist")> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((lib) => {
      lib.GlobalWorkerOptions.workerSrc = `${VENDOR}/pdf.worker.min.mjs`;
      return lib;
    });
  }
  return pdfjsPromise;
}

export function getPdfLib(): Promise<typeof import("pdf-lib")> {
  return import("pdf-lib");
}

/** Open a PDF for reading/rendering. Throws a readable error for passwords and broken files. */
export async function openPdf(data: ArrayBuffer | Uint8Array, password?: string): Promise<PDFDocumentProxy> {
  const pdfjs = await getPdfjs();
  // pdf.js transfers the buffer to its worker; pass a copy so callers can reuse theirs.
  const bytes = data instanceof Uint8Array ? data.slice() : new Uint8Array(data.slice(0));
  try {
    return await pdfjs.getDocument({
      data: bytes,
      password,
      cMapUrl: `${VENDOR}/cmaps/`,
      cMapPacked: true,
      standardFontDataUrl: `${VENDOR}/standard_fonts/`,
      wasmUrl: `${VENDOR}/wasm/`,
      iccUrl: `${VENDOR}/iccs/`,
    }).promise;
  } catch (err) {
    const name = (err as { name?: string })?.name;
    if (name === "PasswordException") {
      throw new Error(password ? "The password is incorrect." : "This PDF is password-protected. Enter its password to open it.");
    }
    throw new Error("This file could not be read as a PDF. It may be damaged or not a PDF.");
  }
}

/** Render one page into a new canvas. `scale` 1 = 72 dpi. */
export async function renderPage(page: PDFPageProxy, scale = 1.5): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  return canvas;
}

/** Small preview images (data URLs) for the first `maxPages` pages. */
export async function pdfThumbnails(
  doc: PDFDocumentProxy,
  opts: { width?: number; maxPages?: number } = {},
): Promise<string[]> {
  const { width = 160, maxPages = doc.numPages } = opts;
  const out: string[] = [];
  for (let i = 1; i <= Math.min(maxPages, doc.numPages); i++) {
    const page = await doc.getPage(i);
    const base = page.getViewport({ scale: 1 });
    const canvas = await renderPage(page, width / base.width);
    out.push(canvas.toDataURL("image/jpeg", 0.8));
    page.cleanup();
  }
  return out;
}

/** Plain text of every page. */
export async function extractPdfText(doc: PDFDocumentProxy): Promise<string[]> {
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let text = "";
    for (const item of content.items) {
      if ("str" in item) {
        text += item.str;
        if (item.hasEOL) text += "\n";
        else text += " ";
      }
    }
    pages.push(text.replace(/[ \t]+\n/g, "\n").trim());
    page.cleanup();
  }
  return pages;
}

export type DocBlock =
  | { type: "h1" | "h2" | "h3" | "p" | "small"; text: string }
  | { type: "li"; text: string }
  | { type: "kv"; label: string; value: string }
  | { type: "hr" }
  | { type: "spacer"; size?: number };

/** pdf-lib's built-in fonts only cover Latin-1; replace what they can't draw. */
function toWinAnsi(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/₹/g, "Rs.")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF€]/g, "?");
}

/**
 * Lay out simple text blocks onto A4 (or Letter) pages with wrapping and page breaks.
 * Good for letters, policies, invoices, reports. Returns PDF bytes.
 */
export async function blocksToPdf(
  blocks: DocBlock[],
  opts: { title?: string; pageSize?: "A4" | "Letter"; margin?: number; fontSize?: number } = {},
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await getPdfLib();
  const pdf = await PDFDocument.create();
  if (opts.title) pdf.setTitle(toWinAnsi(opts.title));
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const [pw, ph] = opts.pageSize === "Letter" ? [612, 792] : [595.28, 841.89];
  const margin = opts.margin ?? 56;
  const base = opts.fontSize ?? 11;
  const maxW = pw - margin * 2;

  let page = pdf.addPage([pw, ph]);
  let y = ph - margin;

  const ensure = (h: number) => {
    if (y - h < margin) {
      page = pdf.addPage([pw, ph]);
      y = ph - margin;
    }
  };

  const wrap = (text: string, f: typeof font, size: number, width: number): string[] => {
    const lines: string[] = [];
    for (const para of toWinAnsi(text).split("\n")) {
      const words = para.split(/\s+/);
      let line = "";
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (f.widthOfTextAtSize(test, size) <= width || !line) line = test;
        else {
          lines.push(line);
          line = w;
        }
      }
      lines.push(line);
    }
    return lines;
  };

  const drawText = (text: string, f: typeof font, size: number, indent = 0, gapAfter = size * 0.6) => {
    const lh = size * 1.45;
    for (const line of wrap(text, f, size, maxW - indent)) {
      ensure(lh);
      page.drawText(line, { x: margin + indent, y: y - size, size, font: f, color: rgb(0.1, 0.1, 0.1) });
      y -= lh;
    }
    y -= gapAfter;
  };

  for (const b of blocks) {
    switch (b.type) {
      case "h1": drawText(b.text, bold, base * 1.8, 0, base); break;
      case "h2": drawText(b.text, bold, base * 1.35, 0, base * 0.6); break;
      case "h3": drawText(b.text, bold, base * 1.1, 0, base * 0.4); break;
      case "p": drawText(b.text, font, base); break;
      case "small": drawText(b.text, font, base * 0.85); break;
      case "li": {
        ensure(base * 1.45);
        page.drawText("•", { x: margin + 4, y: y - base, size: base, font, color: rgb(0.1, 0.1, 0.1) });
        drawText(b.text, font, base, 16, base * 0.25);
        break;
      }
      case "kv": {
        const label = `${toWinAnsi(b.label)}: `;
        const lw = bold.widthOfTextAtSize(label, base);
        ensure(base * 1.45);
        page.drawText(label, { x: margin, y: y - base, size: base, font: bold });
        const lines = wrap(b.value, font, base, maxW - lw);
        lines.forEach((line, i) => {
          if (i > 0) ensure(base * 1.45);
          page.drawText(line, { x: margin + lw, y: y - base, size: base, font });
          y -= base * 1.45;
        });
        y -= base * 0.3;
        break;
      }
      case "hr":
        ensure(12);
        page.drawLine({ start: { x: margin, y: y - 6 }, end: { x: pw - margin, y: y - 6 }, thickness: 0.6, color: rgb(0.8, 0.8, 0.8) });
        y -= 14;
        break;
      case "spacer":
        y -= b.size ?? base;
        break;
    }
  }
  return pdf.save();
}

/** Parse page ranges like "1-3, 5, 8-" into 1-based page numbers within 1..total. */
export function parsePageRanges(input: string, total: number): number[] {
  const pages: number[] = [];
  for (const part of input.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/);
    if (m) {
      const start = m[1] ? parseInt(m[1], 10) : 1;
      const end = m[2] ? parseInt(m[2], 10) : total;
      if (start > end) throw new Error(`"${part}" goes backwards.`);
      for (let p = start; p <= end; p++) pages.push(p);
    } else if (/^\d+$/.test(part)) {
      pages.push(parseInt(part, 10));
    } else {
      throw new Error(`"${part}" is not a page number or range.`);
    }
  }
  const bad = pages.find((p) => p < 1 || p > total);
  if (bad !== undefined) throw new Error(`Page ${bad} does not exist. This PDF has ${total} pages.`);
  return pages;
}
