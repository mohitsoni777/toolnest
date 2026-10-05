"use client";

import { bool, num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { drawForPixels } from "@/features/image/_shared/image-p0-1/canvas";
import { ImageEditor, type EditorSource, type PanelData } from "@/features/image/_shared/image-p0-1/editor";
import { TonePanel } from "@/features/image/_shared/image-p0-1/histogram";
import { MIXES, processMono, type Dither, type GrayMethod, type Style, type Tone } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "style",
    label: "Style",
    default: "gray",
    options: [
      { value: "gray", label: "Grayscale" },
      { value: "bw", label: "Black & white" },
      { value: "film", label: "Film" },
    ],
    hint: "Grayscale keeps every shade; black & white uses only pure black and white; film adds a tone curve, grain and optional toning.",
  },
  {
    type: "select",
    key: "method",
    label: "Conversion",
    default: "luminance",
    options: [
      { value: "luminance", label: "Luminance (Rec. 709) — natural" },
      { value: "luma601", label: "Luma (Rec. 601) — classic TV / JPEG" },
      { value: "average", label: "Average of red, green and blue" },
      { value: "lightness", label: "Lightness (HSL)" },
      { value: "red", label: "Red filter — dark, dramatic skies" },
      { value: "orange", label: "Orange filter — punchy, smooth skin" },
      { value: "yellow", label: "Yellow filter — natural skies" },
      { value: "green", label: "Green filter — lighter foliage" },
      { value: "blue", label: "Blue filter — moody, hazy" },
      { value: "infrared", label: "Infrared look — glowing foliage" },
    ],
    hint: "How colors become shades of gray. Filters mimic colored lenses used with black-and-white film.",
  },
  { type: "slider", key: "contrast", label: "Contrast", default: 0, min: -100, max: 100 },
  { type: "toggle", key: "auto", label: "Automatic threshold (Otsu)", default: false, showIf: (v) => v.style === "bw", hint: "Picks the level that best separates dark and light areas." },
  {
    type: "slider",
    key: "threshold",
    label: "Threshold",
    default: 128,
    min: 1,
    max: 255,
    showIf: (v) => v.style === "bw" && !v.auto,
    hint: "Shades at or above this level become white. With dithering it shifts the overall brightness.",
  },
  {
    type: "select",
    key: "dither",
    label: "Dithering",
    default: "none",
    showIf: (v) => v.style === "bw",
    options: [
      { value: "none", label: "None — solid black and white" },
      { value: "floyd", label: "Floyd–Steinberg — fine, natural dots" },
      { value: "ordered", label: "Ordered (Bayer 4×4) — regular pattern" },
    ],
  },
  { type: "slider", key: "grain", label: "Film grain", default: 30, min: 0, max: 100, suffix: "%", showIf: (v) => v.style === "film" },
  {
    type: "segmented",
    key: "tone",
    label: "Toning",
    default: "neutral",
    showIf: (v) => v.style === "film",
    options: [
      { value: "neutral", label: "Neutral" },
      { value: "warm", label: "Warm" },
      { value: "cool", label: "Cool" },
    ],
  },
];

function settingsOf(o: Values) {
  const style = str(o, "style", "gray");
  const method = str(o, "method", "luminance");
  const dither = str(o, "dither", "none");
  const tone = str(o, "tone", "neutral");
  return {
    style: (style === "bw" || style === "film" ? style : "gray") as Style,
    method: (method === "lightness" || method in MIXES ? method : "luminance") as GrayMethod,
    contrast: num(o, "contrast"),
    threshold: num(o, "threshold", 128),
    autoThreshold: bool(o, "auto"),
    dither: (dither === "floyd" || dither === "ordered" ? dither : "none") as Dither,
    grain: num(o, "grain"),
    tone: (tone === "warm" || tone === "cool" ? tone : "neutral") as Tone,
  };
}

function render(src: EditorSource, o: Values, canvas: HTMLCanvasElement) {
  const { ctx, data } = drawForPixels(src, canvas);
  processMono(data.data, src.width, src.height, settingsOf(o), src.scale);
  ctx.putImageData(data, 0, 0);
}

const panel = (p: PanelData) => <TonePanel before={p.before} after={p.after} />;

export default function GrayscaleAndMonochrome() {
  return (
    <ImageEditor
      options={options}
      render={render}
      storageKey="grayscale-and-monochrome"
      suffix="-mono"
      resetValues={{ style: "gray", method: "luminance", contrast: 0 }}
      renderPanel={panel}
      detailView
      multiple
      note="Dither dots and film grain depend on the pixel size, so judge them in the 100% view. PNG keeps black-and-white results crisp; JPG can blur the dots."
    />
  );
}
