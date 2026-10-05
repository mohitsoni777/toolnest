"use client";

import { ImageTool, bool, num, numOrNull, str, type FieldDef, type Values } from "@/components/tool-kit";
import { targetSize } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "mode",
    label: "Resize by",
    default: "pixels",
    options: [
      { value: "pixels", label: "Pixels" },
      { value: "percent", label: "Percentage" },
    ],
  },
  { type: "number", key: "width", label: "Width", default: 1200, min: 1, suffix: "px", optional: true, showIf: (v) => v.mode === "pixels" },
  { type: "number", key: "height", label: "Height", default: null, min: 1, suffix: "px", optional: true, placeholder: "auto", showIf: (v) => v.mode === "pixels" },
  { type: "toggle", key: "keepRatio", label: "Keep aspect ratio", default: true, hint: "With both sides set, the image fits inside that box.", showIf: (v) => v.mode === "pixels" },
  { type: "slider", key: "percent", label: "Scale", default: 50, min: 1, max: 400, suffix: "%", showIf: (v) => v.mode === "percent" },
];

/** Downscale in halving steps for sharper results than one big jump. */
function drawResized(src: HTMLImageElement, canvas: HTMLCanvasElement, width: number, height: number) {
  let cur: HTMLCanvasElement | HTMLImageElement = src;
  let cw = src.naturalWidth;
  let ch = src.naturalHeight;
  while (cw / 2 > width && ch / 2 > height) {
    const step = document.createElement("canvas");
    step.width = Math.round(cw / 2);
    step.height = Math.round(ch / 2);
    const sctx = step.getContext("2d")!;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(cur, 0, 0, step.width, step.height);
    cur = step;
    cw = step.width;
    ch = step.height;
  }
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(cur, 0, 0, width, height);
}

function render(img: HTMLImageElement, o: Values, canvas: HTMLCanvasElement) {
  const { width, height } = targetSize(img.naturalWidth, img.naturalHeight, {
    mode: str(o, "mode") === "percent" ? "percent" : "pixels",
    width: numOrNull(o, "width"),
    height: numOrNull(o, "height"),
    keepRatio: bool(o, "keepRatio"),
    percent: num(o, "percent", 100),
  });
  drawResized(img, canvas, width, height);
}

export default function ImageResizer() {
  return <ImageTool options={options} render={render} multiple storageKey="image-resizer" suffix="-resized" defaultFormat="jpeg" />;
}
