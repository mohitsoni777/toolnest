"use client";

import { num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { drawForPixels } from "@/features/image/_shared/image-p0-1/canvas";
import { ImageEditor, type EditorSource } from "@/features/image/_shared/image-p0-1/editor";
import { MAX_RADIUS, applyBlur, scaledRadius, type BlurKind } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "kind",
    label: "Blur type",
    default: "gaussian",
    options: [
      { value: "gaussian", label: "Gaussian" },
      { value: "box", label: "Box" },
    ],
    hint: "Gaussian gives a smooth, natural softness; box averages a square of pixels for a flatter look.",
  },
  {
    type: "slider",
    key: "radius",
    label: "Blur radius",
    default: 8,
    min: 0,
    max: MAX_RADIUS,
    step: 0.5,
    suffix: " px",
    hint: "In pixels of the original image. For Gaussian blur this is the standard deviation, as in CSS blur().",
  },
];

const kindOf = (o: Values): BlurKind => (str(o, "kind") === "box" ? "box" : "gaussian");

function render(src: EditorSource, o: Values, canvas: HTMLCanvasElement) {
  const { ctx, data } = drawForPixels(src, canvas);
  applyBlur(data.data, src.width, src.height, kindOf(o), scaledRadius(num(o, "radius"), src.scale));
  ctx.putImageData(data, 0, 0);
}

export default function BlurTool() {
  return (
    <ImageEditor
      options={options}
      render={render}
      storageKey="blur-tool"
      suffix="-blurred"
      resetValues={{ radius: 0 }}
      multiple
      note="Edges are extended rather than faded, so borders don't darken, and transparent areas don't bleed dark halos into the picture."
    />
  );
}
