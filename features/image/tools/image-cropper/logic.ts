/** Pure crop math for the image cropper. No DOM access. */

export interface Size {
  width: number;
  height: number;
}

export interface CropPreset {
  id: string;
  label: string;
  /** Aspect ratio as width / height parts (null = free or from the image). */
  ratio: [number, number] | null;
  /** Recommended output size in pixels (social media presets). */
  target?: Size;
  /** Circular crop. */
  round?: boolean;
}

export const RATIO_PRESETS: CropPreset[] = [
  { id: "free", label: "Free", ratio: null },
  { id: "original", label: "Original", ratio: null },
  { id: "custom", label: "Custom", ratio: null },
  { id: "1:1", label: "1:1", ratio: [1, 1] },
  { id: "circle", label: "Circle", ratio: [1, 1], round: true },
  { id: "4:3", label: "4:3", ratio: [4, 3] },
  { id: "3:4", label: "3:4", ratio: [3, 4] },
  { id: "3:2", label: "3:2", ratio: [3, 2] },
  { id: "2:3", label: "2:3", ratio: [2, 3] },
  { id: "16:9", label: "16:9", ratio: [16, 9] },
  { id: "9:16", label: "9:16", ratio: [9, 16] },
  { id: "5:4", label: "5:4", ratio: [5, 4] },
  { id: "4:5", label: "4:5", ratio: [4, 5] },
];

/** Commonly recommended upload sizes. Platforms change these from time to time. */
export const SOCIAL_PRESETS: CropPreset[] = [
  { id: "ig-square", label: "Instagram post, square (1080 × 1080)", ratio: [1, 1], target: { width: 1080, height: 1080 } },
  { id: "ig-portrait", label: "Instagram post, portrait (1080 × 1350)", ratio: [4, 5], target: { width: 1080, height: 1350 } },
  { id: "story", label: "Instagram / TikTok story, Reels (1080 × 1920)", ratio: [9, 16], target: { width: 1080, height: 1920 } },
  { id: "fb-post", label: "Facebook shared image (1200 × 630)", ratio: [1200, 630], target: { width: 1200, height: 630 } },
  { id: "fb-cover", label: "Facebook page cover (851 × 315)", ratio: [851, 315], target: { width: 851, height: 315 } },
  { id: "x-post", label: "X (Twitter) post image (1600 × 900)", ratio: [16, 9], target: { width: 1600, height: 900 } },
  { id: "x-header", label: "X (Twitter) header (1500 × 500)", ratio: [3, 1], target: { width: 1500, height: 500 } },
  { id: "li-post", label: "LinkedIn post image (1200 × 627)", ratio: [1200, 627], target: { width: 1200, height: 627 } },
  { id: "li-banner", label: "LinkedIn profile banner (1584 × 396)", ratio: [4, 1], target: { width: 1584, height: 396 } },
  { id: "yt-thumb", label: "YouTube thumbnail (1280 × 720)", ratio: [16, 9], target: { width: 1280, height: 720 } },
  { id: "yt-banner", label: "YouTube channel banner (2560 × 1440)", ratio: [16, 9], target: { width: 2560, height: 1440 } },
  { id: "pin", label: "Pinterest pin (1000 × 1500)", ratio: [2, 3], target: { width: 1000, height: 1500 } },
  { id: "avatar", label: "Round profile picture (400 × 400)", ratio: [1, 1], target: { width: 400, height: 400 }, round: true },
];

export function findPreset(id: string): CropPreset {
  return [...RATIO_PRESETS, ...SOCIAL_PRESETS].find((p) => p.id === id) ?? RATIO_PRESETS[0];
}

/** Bounding box of a w×h rectangle rotated by `deg` degrees. Exact for multiples of 90°. */
export function rotateSize(w: number, h: number, deg: number): Size {
  const quarter = ((Math.round(deg) % 360) + 360) % 360;
  if (Math.abs(deg - Math.round(deg)) < 1e-9 && quarter % 90 === 0) {
    return quarter % 180 === 0 ? { width: w, height: h } : { width: h, height: w };
  }
  const r = (deg * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  return { width: c * w + s * h, height: s * w + c * h };
}

/** True when the rotation is closer to 90° or 270° than to 0° or 180°, so width and height swap. */
export function isSideways(deg: number): boolean {
  return Math.abs(Math.round(deg / 90)) % 2 === 1;
}

/**
 * Aspect ratio (width / height) for a preset, or null for the free mode before the user has
 * resized the box. "Original" follows the image, swapping sides when it is turned sideways.
 */
export function presetAspect(p: CropPreset, imgW: number, imgH: number, rotation: number, custom: [number, number]): number | null {
  if (p.id === "free") return null;
  if (p.id === "original") return isSideways(rotation) ? imgH / imgW : imgW / imgH;
  if (p.id === "custom") return custom[0] > 0 && custom[1] > 0 ? custom[0] / custom[1] : null;
  return p.ratio ? p.ratio[0] / p.ratio[1] : null;
}

export type Handle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

/**
 * New crop-box size after dragging a handle by (dx, dy) screen pixels. The box stays centered,
 * so each side moves by the drag distance and the size changes twice as much.
 */
export function resizeCrop(start: Size, handle: Handle, dx: number, dy: number, max: Size, min = 24): Size {
  let w = start.width;
  let h = start.height;
  if (handle.includes("e")) w = start.width + 2 * dx;
  if (handle.includes("w")) w = start.width - 2 * dx;
  if (handle.includes("s")) h = start.height + 2 * dy;
  if (handle.includes("n")) h = start.height - 2 * dy;
  const clamp = (v: number, hi: number) => Math.max(Math.min(min, hi), Math.min(hi, v));
  return { width: clamp(w, max.width), height: clamp(h, max.height) };
}

/** Largest crop box (in screen pixels) that stays inside both the stage and the zoomed, rotated photo. */
export function maxCropSize(stage: Size, media: Size, zoom: number, rotation: number): Size {
  const bb = rotateSize(media.width, media.height, rotation);
  return { width: Math.max(1, Math.min(stage.width, bb.width * zoom)), height: Math.max(1, Math.min(stage.height, bb.height * zoom)) };
}

export function clampSize(s: Size, max: Size): Size {
  return { width: Math.min(s.width, max.width), height: Math.min(s.height, max.height) };
}

/** Final image size: the cropped area itself, or the preset's recommended size when resizing is on. */
export function outputSize(area: Size, target: Size | undefined, resize: boolean): Size & { upscaled: boolean } {
  if (target && resize) return { ...target, upscaled: target.width > area.width + 1 || target.height > area.height + 1 };
  return { width: Math.max(1, Math.round(area.width)), height: Math.max(1, Math.round(area.height)), upscaled: false };
}

/** Normalize an angle to -180…180 degrees. */
export function normalizeAngle(deg: number): number {
  let a = ((deg % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return Math.round(a * 10) / 10;
}
