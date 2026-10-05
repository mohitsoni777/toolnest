"use client";

import { str, type FieldDef, type Values } from "@/components/tool-kit";
import { context2d } from "@/features/image/_shared/image-p0-1/canvas";
import { ImageEditor, type EditorSource } from "@/features/image/_shared/image-p0-1/editor";
import { flipMatrix, type FlipMode } from "./logic";

const options: FieldDef[] = [
  {
    type: "segmented",
    key: "direction",
    label: "Flip",
    default: "horizontal",
    options: [
      { value: "horizontal", label: "Horizontal" },
      { value: "vertical", label: "Vertical" },
      { value: "both", label: "Both" },
    ],
    hint: "Horizontal mirrors left and right (like a selfie); vertical turns the picture upside down.",
  },
];

const modeOf = (o: Values): FlipMode => {
  const m = str(o, "direction", "horizontal");
  return m === "vertical" || m === "both" ? m : "horizontal";
};

function render(src: EditorSource, o: Values, canvas: HTMLCanvasElement) {
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = context2d(canvas);
  const [a, b, c, d, e, f] = flipMatrix(modeOf(o), src.width, src.height);
  ctx.setTransform(a, b, c, d, e, f);
  ctx.drawImage(src.image, 0, 0, src.width, src.height);
}

export default function ImageFlipper() {
  return (
    <ImageEditor
      options={options}
      render={render}
      storageKey="image-flipper"
      suffix="-flipped"
      compare="toggle"
      multiple
      note="Flipping moves whole pixels, so a PNG result is an exact mirror image. “Both” gives the same result as turning the picture 180°."
    />
  );
}
