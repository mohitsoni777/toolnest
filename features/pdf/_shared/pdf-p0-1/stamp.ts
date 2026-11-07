/**
 * Drawing text and images onto existing pages in *visual* coordinates, so a
 * stamp lands where the reader sees it even on rotated or cropped pages.
 */
import type { PDFFont, PDFImage, PDFPage } from "pdf-lib";
import { getPdfLib } from "@/lib/pdf";
import { originForCenteredBox, visualSize, visualToPdf, type Box, type Rotation } from "./geometry";
import { pageBox, pageRotation } from "./pdf-doc";

export interface PageFrame {
  /** Visible area in PDF user space. */
  box: Box;
  rot: Rotation;
  /** Visual width/height in points. */
  width: number;
  height: number;
}

export function pageFrame(page: PDFPage): PageFrame {
  const box = pageBox(page);
  const rot = pageRotation(page);
  const { width, height } = visualSize(box, rot);
  return { box, rot, width, height };
}

/** Height used to center a line of text: from the baseline to the font's ascender. */
export function textBoxHeight(font: PDFFont, size: number): number {
  return font.heightAtSize(size, { descender: false });
}

export interface TextStampOptions {
  text: string;
  font: PDFFont;
  size: number;
  color: [number, number, number];
  opacity?: number;
  /** Visual rotation in degrees, counter-clockwise. */
  angle?: number;
  /** Visual center of the text box. */
  cx: number;
  cy: number;
  /** Optional filled box behind the text (padding in points). */
  background?: { color: [number, number, number]; opacity?: number; padding: number } | null;
}

/** Draw one line of text centered on a visual point. */
export async function drawTextAt(page: PDFPage, frame: PageFrame, o: TextStampOptions): Promise<void> {
  const { degrees, rgb } = await getPdfLib();
  const angle = o.angle ?? 0;
  const w = o.font.widthOfTextAtSize(o.text, o.size);
  const h = textBoxHeight(o.font, o.size);
  if (o.background) {
    const pad = o.background.padding;
    const descent = Math.max(0, o.font.heightAtSize(o.size) - h);
    const bw = w + pad * 2;
    const bh = h + descent + pad * 2;
    // The background box is centered a little lower to cover descenders.
    const shift = descent / 2;
    const bc = { x: o.cx + Math.sin((angle * Math.PI) / 180) * shift, y: o.cy - Math.cos((angle * Math.PI) / 180) * shift };
    const bo = originForCenteredBox(bw, bh, angle, bc.x, bc.y);
    const bp = visualToPdf(bo.x, bo.y, frame.box, frame.rot);
    page.drawRectangle({
      x: bp.x,
      y: bp.y,
      width: bw,
      height: bh,
      rotate: degrees(angle + frame.rot),
      color: rgb(...o.background.color),
      opacity: o.background.opacity ?? 1,
      borderWidth: 0,
    });
  }
  const origin = originForCenteredBox(w, h, angle, o.cx, o.cy);
  const p = visualToPdf(origin.x, origin.y, frame.box, frame.rot);
  page.drawText(o.text, {
    x: p.x,
    y: p.y,
    size: o.size,
    font: o.font,
    color: rgb(...o.color),
    opacity: o.opacity ?? 1,
    rotate: degrees(angle + frame.rot),
  });
}

export interface ImageStampOptions {
  image: PDFImage;
  width: number;
  height: number;
  opacity?: number;
  angle?: number;
  cx: number;
  cy: number;
}

/** Draw an image centered on a visual point. */
export async function drawImageAt(page: PDFPage, frame: PageFrame, o: ImageStampOptions): Promise<void> {
  const { degrees } = await getPdfLib();
  const angle = o.angle ?? 0;
  const origin = originForCenteredBox(o.width, o.height, angle, o.cx, o.cy);
  const p = visualToPdf(origin.x, origin.y, frame.box, frame.rot);
  page.drawImage(o.image, {
    x: p.x,
    y: p.y,
    width: o.width,
    height: o.height,
    opacity: o.opacity ?? 1,
    rotate: degrees(angle + frame.rot),
  });
}

/**
 * pdf-lib appends everything drawn in this session to one new content stream
 * at the end of the page. Moving that stream to the front puts the drawing
 * behind the existing page content.
 */
export async function sendDrawingToBack(page: PDFPage): Promise<void> {
  const { PDFArray } = await getPdfLib();
  const contents = page.node.Contents();
  if (!(contents instanceof PDFArray) || contents.size() < 2) return;
  const last = contents.get(contents.size() - 1);
  contents.remove(contents.size() - 1);
  contents.insert(0, last);
}
