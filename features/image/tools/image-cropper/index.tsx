"use client";

import { useEffect, useRef, useState } from "react";
import Cropper, { type Area, type MediaSize, type Point } from "react-easy-crop";
import { Check, Copy, RotateCcw, RotateCw, Undo2 } from "lucide-react";
import { Alert, Button, Card, Dropzone, Field, NumberInput, SectionTitle, Segmented, Select, Slider, Switch } from "@/components/ui";
import { DownloadButton } from "@/components/ui/actions";
import { cn } from "@/lib/cn";
import { context2d, copyPngToClipboard, createCanvas, drawScaled, encodeCanvas } from "@/features/image/_shared/image-p0-1/canvas";
import { IMAGE_ACCEPT, IMAGE_HINT, decodeImage, type Decoded } from "@/features/image/_shared/image-p0-1/decode";
import { FORMAT_EXT, FORMAT_LABEL, isLossy, outputName, sameFormat, type OutFormat } from "@/features/image/_shared/image-p0-1/formats";
import { useElementSize, useEncodeSupport } from "@/features/image/_shared/image-p0-1/hooks";
import {
  RATIO_PRESETS,
  SOCIAL_PRESETS,
  clampSize,
  findPreset,
  isSideways,
  maxCropSize,
  normalizeAngle,
  outputSize,
  presetAspect,
  resizeCrop,
  type Handle,
  type Size,
} from "./logic";

const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

const HANDLES: { id: Handle; pos: string; cursor: string; label: string }[] = [
  { id: "nw", pos: "left-0 top-0 -translate-x-1/2 -translate-y-1/2", cursor: "cursor-nwse-resize", label: "top-left corner" },
  { id: "n", pos: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2", cursor: "cursor-ns-resize", label: "top edge" },
  { id: "ne", pos: "right-0 top-0 translate-x-1/2 -translate-y-1/2", cursor: "cursor-nesw-resize", label: "top-right corner" },
  { id: "e", pos: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2", cursor: "cursor-ew-resize", label: "right edge" },
  { id: "se", pos: "bottom-0 right-0 translate-x-1/2 translate-y-1/2", cursor: "cursor-nwse-resize", label: "bottom-right corner" },
  { id: "s", pos: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2", cursor: "cursor-ns-resize", label: "bottom edge" },
  { id: "sw", pos: "bottom-0 left-0 -translate-x-1/2 translate-y-1/2", cursor: "cursor-nesw-resize", label: "bottom-left corner" },
  { id: "w", pos: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2", cursor: "cursor-ew-resize", label: "left edge" },
];

const KEY_STEPS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Drag handles around the centered crop box for free-form cropping. */
function FreeHandles({ size, max, onChange }: { size: Size; max: Size; onChange: (s: Size) => void }) {
  const drag = useRef<{ handle: Handle; x: number; y: number; start: Size } | null>(null);
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: size.width, height: size.height }}>
      {HANDLES.map((h) => (
        <span
          key={h.id}
          role="button"
          tabIndex={0}
          aria-label={`Resize the crop from the ${h.label} (arrow keys)`}
          className={cn(
            "pointer-events-auto absolute size-4 touch-none rounded-[3px] border-2 border-white bg-zinc-900/70 shadow outline-none focus-visible:ring-2 focus-visible:ring-blue-400",
            h.pos,
            h.cursor,
          )}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { handle: h.id, x: e.clientX, y: e.clientY, start: size };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d && d.handle === h.id) onChange(resizeCrop(d.start, d.handle, e.clientX - d.x, e.clientY - d.y, max));
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onKeyDown={(e) => {
            const k = KEY_STEPS[e.key];
            if (!k) return;
            e.preventDefault();
            const step = e.shiftKey ? 20 : 5;
            onChange(resizeCrop(size, h.id, k[0] * step, k[1] * step, max));
          }}
        />
      ))}
    </div>
  );
}

/** Crop the (rotated) image to `area`, resize to out×out, and cut a circle when `round`. */
function drawCrop(d: Decoded, area: Area, rotation: number, round: boolean, out: Size): HTMLCanvasElement {
  const crop = createCanvas(area.width, area.height);
  const ctx = context2d(crop);
  ctx.imageSmoothingQuality = "high";
  const r = (rotation * Math.PI) / 180;
  const bbW = Math.abs(Math.cos(r)) * d.width + Math.abs(Math.sin(r)) * d.height;
  const bbH = Math.abs(Math.sin(r)) * d.width + Math.abs(Math.cos(r)) * d.height;
  const quarter = Math.abs(rotation % 90) < 1e-9;
  // Exact multiples of 90° must not resample; use exact bounding boxes for them.
  const boxW = quarter ? (isSideways(rotation) ? d.height : d.width) : bbW;
  const boxH = quarter ? (isSideways(rotation) ? d.width : d.height) : bbH;
  ctx.translate(-area.x + boxW / 2, -area.y + boxH / 2);
  ctx.rotate(r);
  ctx.drawImage(d.image, -d.width / 2, -d.height / 2, d.width, d.height);
  const result = out.width === area.width && out.height === area.height ? crop : drawScaled({ image: crop, width: area.width, height: area.height }, out.width, out.height);
  if (round) {
    const m = context2d(result);
    m.globalCompositeOperation = "destination-in";
    m.beginPath();
    m.ellipse(result.width / 2, result.height / 2, result.width / 2, result.height / 2, 0, 0, Math.PI * 2);
    m.fill();
    m.globalCompositeOperation = "source-over";
  }
  return result;
}

function CropWorkspace({ file, onReset }: { file: File; onReset: () => void }) {
  const support = useEncodeSupport();
  const [decoded, setDecoded] = useState<Decoded | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [presetId, setPresetId] = useState("free");
  const [custom, setCustom] = useState<[number, number]>([7, 5]);
  const [freeSize, setFreeSize] = useState<Size | null>(null);
  const [autoSize, setAutoSize] = useState<Size | null>(null);
  const [media, setMedia] = useState<Size | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [format, setFormat] = useState<OutFormat>(() => {
    const f = sameFormat(file.type, file.name);
    return f === "jpeg" || f === "webp" ? f : "png";
  });
  const [quality, setQuality] = useState(92);
  const [resize, setResize] = useState(true);
  const [copied, setCopied] = useState(false);
  const [stageRef, stage] = useElementSize<HTMLDivElement>();

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    (async () => {
      try {
        const d = await decodeImage(file);
        let u: string;
        if (d.via === "browser") u = URL.createObjectURL(file);
        else {
          // HEIC, TIFF and size-less SVGs are shown from a PNG copy.
          const c = createCanvas(d.width, d.height);
          context2d(c).drawImage(d.image, 0, 0, d.width, d.height);
          u = URL.createObjectURL(await encodeCanvas(c, "png"));
        }
        if (cancelled) {
          URL.revokeObjectURL(u);
          return;
        }
        objectUrl = u;
        setDecoded(d);
        setUrl(u);
      } catch (e) {
        if (!cancelled) setError(errorText(e));
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  const preset = findPreset(presetId);
  const round = Boolean(preset.round);
  const isFree = presetId === "free";
  const maxSize = media && stage.width > 0 ? maxCropSize(stage, media, zoom, rotation) : null;
  const freeBox = isFree && freeSize && maxSize ? clampSize(freeSize, maxSize) : null;
  const imageAspect = decoded ? presetAspect(findPreset("original"), decoded.width, decoded.height, rotation, custom) : null;
  const aspect = freeBox ? freeBox.width / freeBox.height : (decoded ? presetAspect(preset, decoded.width, decoded.height, rotation, custom) : null) ?? imageAspect ?? 1;
  const handleBox = isFree ? (freeBox ?? autoSize) : null;
  const out = area ? outputSize(area, preset.target, resize) : null;

  const choosePreset = (id: string) => {
    // Free mode starts from the current box so switching doesn't jump.
    setFreeSize(id === "free" ? autoSize : null);
    setPresetId(id);
    if (findPreset(id).round && format === "jpeg") setFormat("png");
  };
  const rotateBy = (deg: number) => setRotation((r) => normalizeAngle(r + deg));
  const resetView = () => {
    setZoom(1);
    setRotation(0);
    setCrop({ x: 0, y: 0 });
    setFreeSize(null);
  };

  const render = (): HTMLCanvasElement => {
    if (!decoded || !area || !out) throw new Error("The crop isn't ready yet. Wait for the image to load.");
    return drawCrop(decoded, area, rotation, round, out);
  };
  const ext = FORMAT_EXT[format];
  const name = outputName(file.name, round ? "-circle" : "-cropped", ext);
  const copyImage = () => {
    const png = Promise.resolve().then(() => encodeCanvas(render(), "png"));
    copyPngToClipboard(png)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      })
      .catch((e: unknown) => setError(errorText(e)));
  };

  const formats: OutFormat[] = ["png", "jpeg", ...(support.webp === false ? [] : (["webp"] as OutFormat[])), ...(support.avif ? (["avif"] as OutFormat[]) : [])];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card padded={false} className="overflow-hidden">
          <div ref={stageRef} className="relative h-[360px] bg-zinc-900 sm:h-[460px]">
            {url && decoded ? (
              <>
                <Cropper
                  image={url}
                  crop={crop}
                  zoom={zoom}
                  rotation={rotation}
                  aspect={aspect}
                  minZoom={1}
                  maxZoom={8}
                  cropShape={round ? "round" : "rect"}
                  cropSize={freeBox ?? undefined}
                  showGrid={showGrid}
                  objectFit="contain"
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onRotationChange={(r) => setRotation(normalizeAngle(r))}
                  onCropComplete={(_pct, px) => setArea(px)}
                  onCropSizeChange={(s) => setAutoSize((p) => (p && p.width === s.width && p.height === s.height ? p : s))}
                  setMediaSize={(m: MediaSize) => setMedia((p) => (p && p.width === m.width && p.height === m.height ? p : { width: m.width, height: m.height }))}
                  cropperProps={{ "aria-label": "Crop area. Drag the photo or use the arrow keys to position it." }}
                  mediaProps={{ alt: "Image being cropped" }}
                />
                {handleBox && maxSize && <FreeHandles size={handleBox} max={maxSize} onChange={setFreeSize} />}
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-zinc-400">{error ? "The image could not be opened." : "Opening image…"}</div>
            )}
          </div>
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            <Field label="Zoom">
              <Slider value={zoom} onChange={setZoom} min={1} max={8} step={0.01} format={(v) => `${v.toFixed(2)}×`} aria-label="Zoom" />
            </Field>
            <Field
              label="Rotate"
              aside={
                <span className="flex gap-1">
                  <Button size="sm" variant="ghost" className="px-2" aria-label="Rotate 90° left" title="Rotate 90° left" icon={<RotateCcw />} onClick={() => rotateBy(-90)} />
                  <Button size="sm" variant="ghost" className="px-2" aria-label="Rotate 90° right" title="Rotate 90° right" icon={<RotateCw />} onClick={() => rotateBy(90)} />
                </span>
              }
            >
              <Slider value={rotation} onChange={(v) => setRotation(normalizeAngle(v))} min={-180} max={180} step={0.5} format={(v) => `${v}°`} aria-label="Rotation angle" />
            </Field>
          </div>
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <SectionTitle>Crop shape</SectionTitle>
            <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Aspect ratio">
              {RATIO_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={presetId === p.id}
                  onClick={() => choosePreset(p.id)}
                  className={cn(
                    "h-8 rounded-lg border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
                    presetId === p.id
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900"
                      : "border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {presetId === "custom" && (
              <div className="mt-3 flex items-center gap-2">
                <NumberInput aria-label="Ratio width" value={custom[0]} onChange={(n) => setCustom([n ?? 0, custom[1]])} min={0.01} />
                <span className="text-zinc-500">:</span>
                <NumberInput aria-label="Ratio height" value={custom[1]} onChange={(n) => setCustom([custom[0], n ?? 0])} min={0.01} />
              </div>
            )}
            {presetId === "custom" && !(custom[0] > 0 && custom[1] > 0) && <p className="mt-2 text-xs text-red-600 dark:text-red-400">Enter two numbers above zero, e.g. 7 and 5.</p>}
            {isFree && <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">Drag the white handles to change the crop box, and drag the photo to position it.</p>}
            <Field label="Social media size" className="mt-4">
              <Select
                value={SOCIAL_PRESETS.some((p) => p.id === presetId) ? presetId : ""}
                onChange={(id) => id && choosePreset(id)}
                options={[{ value: "", label: "Choose a platform size…" }, ...SOCIAL_PRESETS.map((p) => ({ value: p.id, label: p.label }))]}
              />
            </Field>
            <div className="mt-4">
              <Switch checked={showGrid} onChange={setShowGrid} label="Show rule-of-thirds grid" />
            </div>
          </Card>

          <Card className="flex flex-col gap-3">
            <SectionTitle>Save</SectionTitle>
            <Field label="Format">
              <Segmented value={format} onChange={setFormat} options={formats.map((f) => ({ value: f, label: FORMAT_LABEL[f] }))} />
            </Field>
            {isLossy(format) && (
              <Field label="Quality">
                <Slider value={quality} onChange={setQuality} min={10} max={100} format={(v) => `${v}%`} aria-label="Quality" />
              </Field>
            )}
            {round && format === "jpeg" && (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                {"JPG can't store transparency, so the corners outside the circle become white. Choose PNG or WebP to keep them transparent."}
              </p>
            )}
            {preset.target && (
              <Switch checked={resize} onChange={setResize} label={`Resize to ${preset.target.width} × ${preset.target.height} px`} description="The recommended upload size for this platform." />
            )}
            {area && out && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                <dt className="text-zinc-500 dark:text-zinc-400">Crop area</dt>
                <dd className="tabular-nums text-zinc-800 dark:text-zinc-200">
                  {area.width} × {area.height} px at x {area.x}, y {area.y}
                </dd>
                <dt className="text-zinc-500 dark:text-zinc-400">Saved image</dt>
                <dd className="tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
                  {out.width} × {out.height} px{round ? ", circular" : ""}
                </dd>
              </dl>
            )}
            {out?.upscaled && <p className="text-xs text-amber-700 dark:text-amber-300">The crop area is smaller than the target size, so it will be enlarged and may look soft. Zoom out or use a larger photo.</p>}
            <div className="flex flex-wrap gap-2">
              <DownloadButton
                size="md"
                variant="primary"
                filename={name}
                disabled={!area}
                getBlob={() => encodeCanvas(render(), format, quality / 100)}
              />
              <Button variant="outline" icon={copied ? <Check /> : <Copy />} onClick={copyImage} disabled={!area}>
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button variant="ghost" icon={<Undo2 />} onClick={resetView} disabled={!decoded}>
                Reset
              </Button>
            </div>
            <Button variant="ghost" size="sm" className="self-start" onClick={onReset}>
              Crop a different image
            </Button>
          </Card>
        </div>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}

export default function ImageCropper() {
  const [file, setFile] = useState<File | null>(null);
  if (!file) {
    return (
      <Dropzone
        accept={IMAGE_ACCEPT}
        allowPaste
        maxSizeMB={200}
        onFiles={(fs) => setFile(fs[0] ?? null)}
        label="Drop an image here or click to choose"
        hint={IMAGE_HINT}
      />
    );
  }
  return <CropWorkspace key={`${file.name}-${file.size}-${file.lastModified}`} file={file} onReset={() => setFile(null)} />;
}
