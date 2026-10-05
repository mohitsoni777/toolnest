export interface ResizeSettings {
  mode: "pixels" | "percent";
  width: number | null;
  height: number | null;
  keepRatio: boolean;
  percent: number;
}

/** Target size for an image of w×h. Throws a readable error for impossible settings. */
export function targetSize(w: number, h: number, s: ResizeSettings): { width: number; height: number } {
  let tw: number;
  let th: number;
  if (s.mode === "percent") {
    tw = (w * s.percent) / 100;
    th = (h * s.percent) / 100;
  } else if (s.keepRatio) {
    if (s.width && s.height) {
      // Fit inside the box without distortion.
      const k = Math.min(s.width / w, s.height / h);
      tw = w * k;
      th = h * k;
    } else if (s.width) {
      tw = s.width;
      th = (h * s.width) / w;
    } else if (s.height) {
      th = s.height;
      tw = (w * s.height) / h;
    } else {
      tw = w;
      th = h;
    }
  } else {
    tw = s.width ?? w;
    th = s.height ?? h;
  }
  const width = Math.max(1, Math.round(tw));
  const height = Math.max(1, Math.round(th));
  if (width > 16384 || height > 16384) throw new Error("The result would be larger than 16,384 px on a side, which browsers can't create.");
  return { width, height };
}
