/** Browser-only canvas helpers for the image-p0-1 tools. Call them from handlers and effects, never during render. */
import { FORMAT_LABEL, FORMAT_MIME, assertCanvasSize, type OutFormat } from "./formats";

/** Something drawable with a known pixel size: a decoded image or a canvas copy of it. */
export interface Picture {
  image: CanvasImageSource;
  width: number;
  height: number;
}

export function createCanvas(w: number, h: number): HTMLCanvasElement {
  assertCanvasSize(w, h);
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
}

export function context2d(canvas: HTMLCanvasElement, willReadFrequently = false): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", { willReadFrequently });
  if (!ctx) throw new Error("Your browser could not create a drawing canvas for this image.");
  return ctx;
}

/** Draw a picture at w×h. Large reductions happen in halving steps, which keeps fine detail sharp. */
export function drawScaled(src: Picture, w: number, h: number, target?: HTMLCanvasElement): HTMLCanvasElement {
  let cur: CanvasImageSource = src.image;
  let cw = src.width;
  let ch = src.height;
  while (cw / 2 > w && ch / 2 > h) {
    const step = createCanvas(Math.max(1, Math.round(cw / 2)), Math.max(1, Math.round(ch / 2)));
    const sctx = context2d(step);
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(cur, 0, 0, step.width, step.height);
    cur = step;
    cw = step.width;
    ch = step.height;
  }
  assertCanvasSize(w, h);
  const out = target ?? createCanvas(w, h);
  out.width = Math.round(w);
  out.height = Math.round(h);
  const ctx = context2d(out);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(cur, 0, 0, out.width, out.height);
  return out;
}

/** A copy whose long side is at most `maxSide`, plus its scale relative to the original (1 when no resize was needed). */
export function makePreview(src: Picture, maxSide: number): Picture & { scale: number } {
  const k = Math.min(1, maxSide / Math.max(src.width, src.height));
  if (k >= 1) return { image: src.image, width: src.width, height: src.height, scale: 1 };
  const w = Math.max(1, Math.round(src.width * k));
  const h = Math.max(1, Math.round(src.height * k));
  return { image: drawScaled(src, w, h), width: w, height: h, scale: w / src.width };
}

/** Size the canvas to the picture, draw it, and return the pixels for editing. */
export function drawForPixels(src: Picture, canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; data: ImageData } {
  assertCanvasSize(src.width, src.height);
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = context2d(canvas, true);
  ctx.clearRect(0, 0, src.width, src.height);
  ctx.drawImage(src.image, 0, 0, src.width, src.height);
  return { ctx, data: ctx.getImageData(0, 0, src.width, src.height) };
}

/** A copy of the canvas on a solid background, for formats without transparency. */
export function flatten(canvas: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const out = createCanvas(canvas.width, canvas.height);
  const ctx = context2d(out);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0);
  return out;
}

/**
 * Encode a canvas. JPG is flattened onto `matte`. Throws a readable error when the browser
 * can't write the format (Safari, for example, silently returns PNG for WebP).
 */
export async function encodeCanvas(canvas: HTMLCanvasElement, format: OutFormat, quality = 0.9, matte = "#ffffff"): Promise<Blob> {
  const src = format === "jpeg" ? flatten(canvas, matte) : canvas;
  const q = Math.max(0.01, Math.min(1, quality));
  const blob = await new Promise<Blob | null>((resolve) => src.toBlob(resolve, FORMAT_MIME[format], format === "png" ? undefined : q));
  if (!blob) throw new Error(`Your browser could not save this image as ${FORMAT_LABEL[format]}. It may be too large.`);
  if (blob.type !== FORMAT_MIME[format]) throw new Error(`This browser can't save ${FORMAT_LABEL[format]} files. Choose another format.`);
  return blob;
}

const support = new Map<OutFormat, Promise<boolean>>();

/** Whether canvas.toBlob can write this format in the current browser (checked once, then cached). */
export function canEncode(format: OutFormat): Promise<boolean> {
  if (format === "png" || format === "jpeg") return Promise.resolve(true);
  let p = support.get(format);
  if (!p) {
    p = new Promise<boolean>((resolve) => {
      try {
        const c = document.createElement("canvas");
        c.width = 2;
        c.height = 2;
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#c33";
          ctx.fillRect(0, 0, 1, 1);
        }
        c.toBlob((b) => resolve(!!b && b.type === FORMAT_MIME[format]), FORMAT_MIME[format], 0.8);
      } catch {
        resolve(false);
      }
    });
    support.set(format, p);
  }
  return p;
}

/**
 * Put a PNG on the clipboard. Pass the promise straight away (don't await it first) so slow renders
 * keep the click's clipboard permission in Safari.
 */
export async function copyPngToClipboard(png: Promise<Blob>): Promise<void> {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    throw new Error("Copying images isn't supported in this browser. Use Download instead.");
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
  } catch {
    // Report the real problem when making the image failed, otherwise the clipboard refused.
    const failure = await png.then(
      () => null,
      (e: unknown) => e,
    );
    if (failure instanceof Error) throw failure;
    throw new Error("The browser blocked copying the image. Use Download instead.");
  }
}

/** Whether any pixel of the canvas is not fully opaque. Reads in strips to keep memory low. */
export function canvasHasAlpha(canvas: HTMLCanvasElement): boolean {
  const ctx = context2d(canvas, true);
  const w = canvas.width;
  const h = canvas.height;
  const rows = Math.max(1, Math.floor(4_000_000 / Math.max(1, w)));
  for (let y = 0; y < h; y += rows) {
    const data = ctx.getImageData(0, y, w, Math.min(rows, h - y)).data;
    for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) return true;
  }
  return false;
}

/** Pixels of a whole canvas. */
export function readPixels(canvas: HTMLCanvasElement): ImageData {
  return context2d(canvas, true).getImageData(0, 0, canvas.width, canvas.height);
}
