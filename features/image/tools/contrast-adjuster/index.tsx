"use client";

import { bool, num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { drawForPixels } from "@/features/image/_shared/image-p0-1/canvas";
import { ImageEditor, type EditorSource, type PanelData } from "@/features/image/_shared/image-p0-1/editor";
import { applyLut, lumaHistogram, makeLut } from "@/features/image/_shared/image-p0-1/filters";
import { TonePanel } from "@/features/image/_shared/image-p0-1/histogram";
import { autoLevelsRange, composeLuts, contrastLut, levelsLut, mappedMean } from "./logic";

const options: FieldDef[] = [
  { type: "slider", key: "contrast", label: "Contrast", default: 25, min: -100, max: 100, hint: "+100 doubles the spread of tones; −100 makes the image flat gray." },
  {
    type: "segmented",
    key: "pivot",
    label: "Center contrast on",
    default: "mid",
    options: [
      { value: "mid", label: "Middle gray" },
      { value: "mean", label: "Average tone" },
    ],
    hint: "Average tone keeps the overall brightness steady for very dark or bright photos.",
  },
  { type: "toggle", key: "auto", label: "Stretch to full range first (auto levels)", default: false, hint: "Makes the darkest tone black and the brightest white, ignoring 0.5% of outliers." },
];

function render(src: EditorSource, o: Values, canvas: HTMLCanvasElement) {
  const { ctx, data } = drawForPixels(src, canvas);
  const hist = lumaHistogram(data.data);
  let levels = makeLut((v) => v);
  if (bool(o, "auto")) {
    const range = autoLevelsRange(hist);
    levels = levelsLut(range.lo, range.hi);
  }
  const pivot = str(o, "pivot") === "mean" ? mappedMean(hist, levels) : 127.5;
  applyLut(data.data, composeLuts(levels, contrastLut(num(o, "contrast"), pivot)));
  ctx.putImageData(data, 0, 0);
}

const panel = (p: PanelData) => <TonePanel before={p.before} after={p.after} />;

export default function ContrastAdjuster() {
  return (
    <ImageEditor
      options={options}
      render={render}
      storageKey="contrast-adjuster"
      suffix="-contrast"
      resetValues={{ contrast: 0, auto: false }}
      renderPanel={panel}
      multiple
      note="A wider histogram means more contrast. If the pure black or white share climbs, shadow or highlight detail is being clipped."
    />
  );
}
