"use client";

import { RotateCcw, RotateCw, Repeat } from "lucide-react";
import { bool, num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { context2d } from "@/features/image/_shared/image-p0-1/canvas";
import { ImageEditor, type EditorAction, type EditorSource } from "@/features/image/_shared/image-p0-1/editor";
import { normalizeAngle, outputDims, type Fit } from "./logic";

const options: FieldDef[] = [
  {
    type: "slider",
    key: "angle",
    label: "Angle",
    default: 90,
    min: -180,
    max: 180,
    step: 0.5,
    suffix: "°",
    hint: "Positive turns clockwise. Small angles straighten a tilted horizon.",
  },
  {
    type: "segmented",
    key: "fit",
    label: "Canvas",
    default: "expand",
    options: [
      { value: "expand", label: "Fit whole image" },
      { value: "crop", label: "Crop corners" },
      { value: "keep", label: "Keep size" },
    ],
    hint: "Fit grows the canvas so nothing is cut off; Crop trims the empty corners; Keep size keeps the original dimensions.",
  },
  { type: "toggle", key: "transparent", label: "Transparent corners", default: true, hint: "PNG and WebP keep empty corners transparent." },
  { type: "color", key: "background", label: "Background color", default: "#ffffff", hint: "Fills empty corners when transparency is off, and always in JPG." },
];

const fitOf = (o: Values): Fit => {
  const f = str(o, "fit", "expand");
  return f === "crop" || f === "keep" ? f : "expand";
};

function render(src: EditorSource, o: Values, canvas: HTMLCanvasElement) {
  const angle = normalizeAngle(num(o, "angle"));
  const { width, height } = outputDims(src.width, src.height, angle, fitOf(o));
  canvas.width = width;
  canvas.height = height;
  const ctx = context2d(canvas);
  if (!bool(o, "transparent")) {
    ctx.fillStyle = str(o, "background", "#ffffff");
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.translate(width / 2, height / 2);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.drawImage(src.image, -src.width / 2, -src.height / 2, src.width, src.height);
}

const outputSize = (w: number, h: number, o: Values) => outputDims(w, h, normalizeAngle(num(o, "angle")), fitOf(o));
const matte = (o: Values) => str(o, "background", "#ffffff");

const actions: EditorAction[] = [
  { label: "90° left", icon: <RotateCcw />, apply: (o) => ({ ...o, angle: normalizeAngle(num(o, "angle") - 90) }) },
  { label: "90° right", icon: <RotateCw />, apply: (o) => ({ ...o, angle: normalizeAngle(num(o, "angle") + 90) }) },
  { label: "180°", icon: <Repeat />, apply: (o) => ({ ...o, angle: normalizeAngle(num(o, "angle") + 180) }) },
];

export default function ImageRotator() {
  return (
    <ImageEditor
      options={options}
      render={render}
      storageKey="image-rotator"
      suffix="-rotated"
      compare="toggle"
      resetValues={{ angle: 0 }}
      actions={actions}
      outputSize={outputSize}
      matte={matte}
      multiple
      note="Turns of 90° and 180° move pixels exactly, with no loss of sharpness. Other angles are resampled with high-quality smoothing."
    />
  );
}
