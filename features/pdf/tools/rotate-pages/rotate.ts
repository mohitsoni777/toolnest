/** Applies pending rotations to a PDF with pdf-lib (loaded on demand). */
import type { PDFDocument } from "pdf-lib";
import { getPdfLib } from "@/lib/pdf";
import { isRightAngle, normAngle, visualSize } from "@/features/pdf/_shared/pdf-p0-1/geometry";
import { pageBox, pageRotation, rotatePageBy } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { customRotationLayout, type CustomFit, type RotationMap } from "./logic";

/**
 * Turn one page by a non-right angle. The page is redrawn onto a new upright
 * page (vector content stays vector); links and form fields of that page are not kept.
 */
export async function rotatePageByAngle(doc: PDFDocument, index: number, angle: number, fit: CustomFit): Promise<void> {
  const { degrees } = await getPdfLib();
  const page = doc.getPage(index);
  const box = pageBox(page);
  const rot = pageRotation(page);
  const vis = visualSize(box, rot);
  const layout = customRotationLayout(vis.width, vis.height, box.width, box.height, rot, angle, fit);
  let embedded = null;
  try {
    embedded = await doc.embedPage(page, { left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height });
  } catch {
    // A page without content (blank) has nothing to draw.
  }
  const fresh = doc.insertPage(index, [layout.pageW, layout.pageH]);
  if (embedded) {
    fresh.drawPage(embedded, { x: layout.x, y: layout.y, xScale: layout.scale, yScale: layout.scale, rotate: degrees(layout.ccw) });
  }
  doc.removePage(index + 1);
}

/** Apply every pending rotation. Right angles use the page's /Rotate; other angles redraw the page. */
export async function applyRotations(doc: PDFDocument, map: RotationMap, fit: CustomFit, onPage?: (done: number, total: number) => void): Promise<{ simple: number; custom: number }> {
  const entries = Object.entries(map)
    .map(([k, v]) => [Number(k), normAngle(v)] as const)
    .filter(([, v]) => v !== 0);
  let simple = 0;
  let custom = 0;
  for (let i = 0; i < entries.length; i++) {
    const [index, angle] = entries[i];
    if (index < 0 || index >= doc.getPageCount()) continue;
    if (isRightAngle(angle)) {
      await rotatePageBy(doc.getPage(index), angle);
      simple++;
    } else {
      await rotatePageByAngle(doc, index, angle, fit);
      custom++;
    }
    onPage?.(i + 1, entries.length);
  }
  return { simple, custom };
}
