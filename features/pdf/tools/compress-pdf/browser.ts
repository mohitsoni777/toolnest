/** Browser-only parts of Compress PDF: canvas image codec and page rasterizing. Call from handlers. */
import type { PDFDocumentProxy } from "pdfjs-dist";
import { getPdfLib, renderPage } from "@/lib/pdf";
import { canvasToBlob } from "@/lib/files";
import { copyDocInfo, loadEditablePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { renderScale } from "./logic";
import type { ImageCodec } from "./optimize";

function canvas2d(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported in this browser.");
  return { canvas, ctx };
}

/** Resize in halving steps (sharper than one big jump), then encode as JPEG. */
async function encodeJpeg(source: CanvasImageSource, srcW: number, srcH: number, width: number, height: number, quality: number): Promise<Uint8Array> {
  let cur: CanvasImageSource = source;
  let cw = srcW;
  let ch = srcH;
  const temps: HTMLCanvasElement[] = [];
  while (cw / 2 >= width && ch / 2 >= height) {
    const step = canvas2d(Math.round(cw / 2), Math.round(ch / 2));
    step.ctx.imageSmoothingQuality = "high";
    step.ctx.drawImage(cur, 0, 0, step.canvas.width, step.canvas.height);
    temps.push(step.canvas);
    cur = step.canvas;
    cw = step.canvas.width;
    ch = step.canvas.height;
  }
  const out = canvas2d(width, height);
  out.ctx.fillStyle = "#ffffff";
  out.ctx.fillRect(0, 0, width, height);
  out.ctx.imageSmoothingQuality = "high";
  out.ctx.drawImage(cur, 0, 0, width, height);
  const blob = await canvasToBlob(out.canvas, "image/jpeg", quality);
  for (const t of [...temps, out.canvas]) {
    t.width = 0;
    t.height = 0;
  }
  return new Uint8Array(await blob.arrayBuffer());
}

export const canvasCodec: ImageCodec = {
  async fromJpeg(bytes, srcW, srcH, width, height, quality) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    // Ignore EXIF orientation: PDF readers draw the raw pixels.
    const bmp = await createImageBitmap(new Blob([copy.buffer], { type: "image/jpeg" }), { imageOrientation: "none" });
    try {
      if (bmp.width !== srcW || bmp.height !== srcH) throw new Error("Unexpected JPEG size.");
      return await encodeJpeg(bmp, srcW, srcH, width, height, quality);
    } finally {
      bmp.close();
    }
  },
  async fromRgba(rgba, srcW, srcH, width, height, quality) {
    const src = canvas2d(srcW, srcH);
    src.ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), srcW, srcH), 0, 0);
    try {
      return await encodeJpeg(src.canvas, srcW, srcH, width, height, quality);
    } finally {
      src.canvas.width = 0;
      src.canvas.height = 0;
    }
  },
};

function toGrayscale(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    d[i] = g;
    d[i + 1] = g;
    d[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Re-render every page as a JPEG image at `dpi` and build a new PDF from them.
 * Pages keep their size; text becomes part of the picture.
 */
export async function rasterizePdf(
  source: PDFDocumentProxy,
  originalBytes: Uint8Array,
  opts: { dpi: number; quality: number; grayscale: boolean; signal: AbortSignal; onProgress: (done: number, total: number) => void },
): Promise<{ bytes: Uint8Array; reducedDpiPages: number }> {
  const { PDFDocument } = await getPdfLib();
  const out = await PDFDocument.create();
  try {
    await copyDocInfo(await loadEditablePdf(originalBytes, { updateMetadata: false }), out);
  } catch {
    // Document info is optional.
  }
  let reduced = 0;
  for (let i = 1; i <= source.numPages; i++) {
    if (opts.signal.aborted) throw new Error("Cancelled.");
    opts.onProgress(i - 1, source.numPages);
    const page = await source.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const rs = renderScale(vp.width, vp.height, opts.dpi);
    if (rs.reduced) reduced++;
    const canvas = await renderPage(page, rs.scale);
    if (opts.grayscale) toGrayscale(canvas);
    const blob = await canvasToBlob(canvas, "image/jpeg", opts.quality);
    canvas.width = 0;
    canvas.height = 0;
    page.cleanup();
    const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const p = out.addPage([vp.width, vp.height]);
    p.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
  }
  opts.onProgress(source.numPages, source.numPages);
  return { bytes: await out.save({ useObjectStreams: true }), reducedDpiPages: reduced };
}
