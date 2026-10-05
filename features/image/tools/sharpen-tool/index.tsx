"use client";

import { num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { drawForPixels } from "@/features/image/_shared/image-p0-1/canvas";
import { ImageEditor, type EditorSource } from "@/features/image/_shared/image-p0-1/editor";
import { sharpenPixels, type SharpenMethod } from "./logic";

const isUsm = (v: Values) => v.method !== "kernel";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "method",
    label: "Method",
    default: "usm",
    options: [
      { value: "usm", label: "Unsharp mask" },
      { value: "kernel", label: "3×3 kernel" },
    ],
    hint: "Unsharp mask is adjustable and gentle; the 3×3 convolution kernel is the classic fixed-width sharpen.",
  },
  { type: "slider", key: "amount", label: "Amount", default: 80, min: 0, max: 300, suffix: "%", hint: "How strongly edges are boosted." },
  {
    type: "slider",
    key: "radius",
    label: "Radius",
    default: 1.2,
    min: 0.3,
    max: 6,
    step: 0.1,
    suffix: " px",
    showIf: isUsm,
    hint: "0.5–1.5 px for fine detail and web images, 2–4 px for a bolder look.",
  },
  {
    type: "slider",
    key: "threshold",
    label: "Threshold",
    default: 3,
    min: 0,
    max: 40,
    showIf: isUsm,
    hint: "Leaves differences smaller than this alone, so noise and skin texture aren't sharpened.",
  },
  { type: "slider", key: "detail", label: "Detail enhancement", default: 0, min: 0, max: 100, suffix: "%", hint: "Boosts local contrast with a wide, gentle pass, like a clarity slider." },
];

function render(src: EditorSource, o: Values, canvas: HTMLCanvasElement) {
  const { ctx, data } = drawForPixels(src, canvas);
  const method: SharpenMethod = str(o, "method") === "kernel" ? "kernel" : "usm";
  sharpenPixels(
    data.data,
    src.width,
    src.height,
    { method, amount: num(o, "amount"), radius: num(o, "radius", 1.2), threshold: num(o, "threshold"), detail: num(o, "detail") },
    src.scale,
    src.fullWidth,
    src.fullHeight,
  );
  ctx.putImageData(data, 0, 0);
}

export default function SharpenTool() {
  return (
    <ImageEditor
      options={options}
      render={render}
      storageKey="sharpen-tool"
      suffix="-sharpened"
      resetValues={{ amount: 0, detail: 0 }}
      detailView
      multiple
      note="Judge sharpening at 100%: the fitted preview is scaled down, which hides fine detail. Too much sharpening shows as bright halos along edges."
    />
  );
}
