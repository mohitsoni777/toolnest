"use client";

import { num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { drawForPixels } from "@/features/image/_shared/image-p0-1/canvas";
import { ImageEditor, type EditorSource, type PanelData } from "@/features/image/_shared/image-p0-1/editor";
import { applyLut } from "@/features/image/_shared/image-p0-1/filters";
import { TonePanel } from "@/features/image/_shared/image-p0-1/histogram";
import { brightnessLut, type BrightnessMode } from "./logic";

const options: FieldDef[] = [
  { type: "slider", key: "brightness", label: "Brightness", default: 20, min: -100, max: 100, hint: "Negative values darken, positive values brighten." },
  {
    type: "select",
    key: "mode",
    label: "Method",
    default: "natural",
    options: [
      { value: "natural", label: "Natural — brightens midtones, protects highlights" },
      { value: "linear", label: "Linear — like CSS brightness(), may clip highlights" },
      { value: "shift", label: "Shift — adds light evenly, lifts the blacks" },
    ],
  },
];

const modeOf = (o: Values): BrightnessMode => {
  const m = str(o, "mode", "natural");
  return m === "linear" || m === "shift" ? m : "natural";
};

function render(src: EditorSource, o: Values, canvas: HTMLCanvasElement) {
  const { ctx, data } = drawForPixels(src, canvas);
  applyLut(data.data, brightnessLut(num(o, "brightness"), modeOf(o)));
  ctx.putImageData(data, 0, 0);
}

const panel = (p: PanelData) => <TonePanel before={p.before} after={p.after} />;

export default function BrightnessAdjuster() {
  return (
    <ImageEditor
      options={options}
      render={render}
      storageKey="brightness-adjuster"
      suffix="-brightened"
      resetValues={{ brightness: 0 }}
      renderPanel={panel}
      multiple
      note="Watch the “Pure white pixels” row: if it jumps, highlights are being clipped. The Natural method avoids that."
    />
  );
}
