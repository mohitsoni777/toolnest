import { alignedCenter, rotatedBounds, type HAlign, type VAlign } from "@/features/pdf/_shared/pdf-p0-1/geometry";

export type WatermarkPosition =
  | "center"
  | "tile"
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export const POSITION_OPTIONS: { value: WatermarkPosition; label: string }[] = [
  { value: "center", label: "Center" },
  { value: "tile", label: "Tiled across the page" },
  { value: "top-left", label: "Top left" },
  { value: "top-center", label: "Top center" },
  { value: "top-right", label: "Top right" },
  { value: "middle-left", label: "Middle left" },
  { value: "middle-right", label: "Middle right" },
  { value: "bottom-left", label: "Bottom left" },
  { value: "bottom-center", label: "Bottom center" },
  { value: "bottom-right", label: "Bottom right" },
];

/**
 * Centers (visual coordinates) of every copy of a w×h watermark rotated by
 * `angle` on a page of pageW×pageH. `spacing` is the gap between tiles as a
 * fraction of the rotated size (0.5 = half a watermark).
 */
export function watermarkCenters(
  position: WatermarkPosition,
  pageW: number,
  pageH: number,
  w: number,
  h: number,
  angle: number,
  margin: number,
  spacing = 0.5,
): { x: number; y: number }[] {
  const b = rotatedBounds(w, h, angle);
  if (position === "center") return [{ x: pageW / 2, y: pageH / 2 }];
  if (position === "tile") {
    const stepX = Math.max(b.width * (1 + spacing), 12);
    const stepY = Math.max(b.height * (1 + spacing), 12);
    const out: { x: number; y: number }[] = [];
    const rows = Math.ceil(pageH / stepY / 2) + 1;
    const cols = Math.ceil(pageW / stepX / 2) + 1;
    for (let r = -rows; r <= rows; r++) {
      const offset = Math.abs(r) % 2 === 1 ? stepX / 2 : 0;
      for (let c = -cols - 1; c <= cols; c++) {
        const x = pageW / 2 + c * stepX + offset;
        const y = pageH / 2 + r * stepY;
        // Keep copies that are at least partly on the page.
        if (x + b.width / 2 < 0 || x - b.width / 2 > pageW || y + b.height / 2 < 0 || y - b.height / 2 > pageH) continue;
        out.push({ x, y });
        if (out.length > 400) return out;
      }
    }
    return out;
  }
  const [v, hz] = position.split("-") as [string, string];
  const va: VAlign = v === "top" ? "top" : v === "bottom" ? "bottom" : "middle";
  const ha: HAlign = hz === "left" ? "left" : hz === "right" ? "right" : "center";
  return [alignedCenter(pageW, pageH, b.width, b.height, ha, va, margin, margin)];
}

/** Font size that makes `text` span `fraction` of the page width (given its width at size 1). */
export function fitFontSize(widthAtOne: number, pageW: number, fraction: number): number {
  if (!(widthAtOne > 0) || !(pageW > 0)) return 12;
  return Math.min(600, Math.max(4, (pageW * fraction) / widthAtOne));
}

export interface WatermarkCheck {
  kind: "text" | "image";
  text: string;
  hasImage: boolean;
  sizePct: number;
  opacity: number;
}

/** First problem with the settings, or null. */
export function watermarkProblem(c: WatermarkCheck): string | null {
  if (c.kind === "text" && !c.text.trim()) return "Type the watermark text.";
  if (c.kind === "image" && !c.hasImage) return "Choose an image (PNG, JPG, WebP or GIF) to use as the watermark.";
  if (!(c.sizePct >= 1 && c.sizePct <= 150)) return "Size must be between 1% and 150% of the page width.";
  if (!(c.opacity >= 1 && c.opacity <= 100)) return "Opacity must be between 1% and 100%.";
  return null;
}
