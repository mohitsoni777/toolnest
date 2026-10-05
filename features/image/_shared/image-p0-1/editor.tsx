"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, RotateCcw, Undo2 } from "lucide-react";
import { Alert, Button, Card, Dropzone, Field, Segmented, Slider, Spinner } from "@/components/ui";
import { DownloadButton } from "@/components/ui/actions";
import { FieldsForm, defaultValues, type FieldDef, type Values } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { useDebouncedValue } from "@/hooks/useClient";
import { formatBytes } from "@/lib/format";
import { zipFiles } from "@/lib/zip";
import { context2d, copyPngToClipboard, createCanvas, encodeCanvas, makePreview, readPixels, type Picture } from "./canvas";
import { CompareStage, type CompareMode } from "./compare";
import { IMAGE_ACCEPT, IMAGE_HINT, decodeImage, type Decoded } from "./decode";
import { FORMAT_EXT, FORMAT_LABEL, isLossy, outputName, sameFormat, type OutFormat } from "./formats";
import { useEncodeSupport } from "./hooks";

/** What a tool's render function receives: the preview copy, a 1:1 crop, or the full image for export. */
export interface EditorSource extends Picture {
  /** Size relative to the original: 1 for exports and the 100% view, smaller for the live preview. Multiply pixel distances such as radii by it. */
  scale: number;
  /** Size of the full original image. */
  fullWidth: number;
  fullHeight: number;
}

/** Draw the result into `canvas` (set its width/height first). Pass a module-level function so its identity is stable. */
export type EditorRender = (src: EditorSource, options: Values, canvas: HTMLCanvasElement) => void | Promise<void>;

export interface EditorAction {
  label: string;
  icon?: ReactNode;
  /** Return the options after this quick action. */
  apply: (options: Values) => Values;
}

export interface PanelData {
  before: ImageData;
  after: ImageData;
}

export interface ImageEditorProps {
  options: FieldDef[];
  render: EditorRender;
  storageKey: string;
  /** Added to downloaded file names, e.g. "-rotated". */
  suffix: string;
  /** "split" shows a draggable before/after divider; "toggle" switches between result and original (for tools that change the shape). */
  compare?: "split" | "toggle";
  /** Values the Reset button restores; defaults to the option defaults. */
  resetValues?: Values;
  /** Quick buttons that change the options, e.g. "Rotate 90° right". */
  actions?: EditorAction[];
  /** Offer a 100% view that processes a full-resolution crop (for detail work such as sharpening). */
  detailView?: boolean;
  /** Extra panel under the preview, given the previewed pixels. Pass a module-level function. */
  renderPanel?: (p: PanelData) => ReactNode;
  /** Exact output size for a full-size w×h input, shown in the info line. Default: unchanged. */
  outputSize?: (w: number, h: number, options: Values) => { width: number; height: number };
  /** Background used for JPG, which has no transparency. Default white. */
  matte?: (options: Values) => string;
  note?: ReactNode;
  multiple?: boolean;
  /** Longest side of the live preview in pixels. */
  previewMax?: number;
}

const DETAIL_W = 960;
const DETAIL_H = 640;
const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong while processing the image.");
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

interface Loaded {
  file: File;
  decoded: Decoded;
  preview: Picture & { scale: number };
}

/** A full-resolution crop of the original centered on `focus` (relative 0–1 coordinates). */
function detailSource(d: Decoded, focus: { x: number; y: number }): EditorSource {
  const w = Math.min(d.width, DETAIL_W);
  const h = Math.min(d.height, DETAIL_H);
  const left = Math.round(Math.min(d.width - w, Math.max(0, focus.x * d.width - w / 2)));
  const top = Math.round(Math.min(d.height - h, Math.max(0, focus.y * d.height - h / 2)));
  const c = createCanvas(w, h);
  context2d(c).drawImage(d.image, left, top, w, h, 0, 0, w, h);
  return { image: c, width: w, height: h, scale: 1, fullWidth: d.width, fullHeight: d.height };
}

/** Thumbnail with a rectangle marking the area shown in the 100% view; click or use arrow keys to move it. */
function Navigator({ picture, fullWidth, fullHeight, focus, onFocus }: { picture: Picture; fullWidth: number; fullHeight: number; focus: { x: number; y: number }; onFocus: (f: { x: number; y: number }) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dragging = useRef(false);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const k = Math.min(1, 220 / Math.max(picture.width, picture.height));
    c.width = Math.max(1, Math.round(picture.width * k));
    c.height = Math.max(1, Math.round(picture.height * k));
    c.getContext("2d")?.drawImage(picture.image, 0, 0, c.width, c.height);
  }, [picture]);
  const rw = Math.min(1, DETAIL_W / fullWidth);
  const rh = Math.min(1, DETAIL_H / fullHeight);
  const left = Math.min(1 - rw, Math.max(0, focus.x - rw / 2));
  const top = Math.min(1 - rh, Math.max(0, focus.y - rh / 2));
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onFocus({ x: clamp01((e.clientX - r.left) / r.width), y: clamp01((e.clientY - r.top) / r.height) });
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    onFocus({ x: clamp01(focus.x + m[0]), y: clamp01(focus.y + m[1]) });
  };
  return (
    <div className="flex flex-col items-start gap-1">
      <div
        tabIndex={0}
        role="group"
        aria-label="Area shown at 100%. Click the thumbnail or use the arrow keys to move it."
        className="relative cursor-crosshair touch-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) pick(e);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onKeyDown={onKey}
      >
        <canvas ref={ref} className="block max-w-[220px] rounded-md" />
        <div className="pointer-events-none absolute border-2 border-blue-500 bg-blue-500/15" style={{ left: `${left * 100}%`, top: `${top * 100}%`, width: `${rw * 100}%`, height: `${rh * 100}%` }} />
      </div>
      <span className="text-xs text-zinc-500 dark:text-zinc-400">Click or drag on the thumbnail to choose the area.</span>
    </div>
  );
}

/**
 * Single-image editor with a live preview, before/after comparison, reset, quick actions,
 * copy to clipboard, download in PNG/JPG/WebP (AVIF where supported) and batch ZIP export.
 */
export function ImageEditor({
  options,
  render,
  storageKey,
  suffix,
  compare = "split",
  resetValues,
  actions = [],
  detailView = false,
  renderPanel,
  outputSize,
  matte,
  note,
  multiple = false,
  previewMax = 1600,
}: ImageEditorProps) {
  const support = useEncodeSupport();
  const optDefaults = useMemo(() => defaultValues(options), [options]);
  const [saved, setSaved] = useLocalStorageState<Values>(`image-p0-1:${storageKey}`, optDefaults);
  const opts: Values = { ...optDefaults, ...saved };
  const setOpt = (k: string, v: unknown) => setSaved((p) => ({ ...optDefaults, ...p, [k]: v }));
  const setAll = (v: Values) => setSaved({ ...optDefaults, ...v });

  const [files, setFiles] = useState<File[]>([]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [format, setFormat] = useState<OutFormat>("png");
  const [quality, setQuality] = useState(90);
  const [mode, setMode] = useState<CompareMode>(compare === "split" ? "split" : "after");
  const [view, setView] = useState<"fit" | "detail">("fit");
  const [focus, setFocus] = useState({ x: 0.5, y: 0.5 });
  const [result, setResult] = useState<{ w: number; h: number; bw: number; bh: number } | null>(null);
  const [panel, setPanel] = useState<PanelData | null>(null);
  const [copied, setCopied] = useState(false);
  const afterRef = useRef<HTMLCanvasElement>(null);
  const beforeRef = useRef<HTMLCanvasElement>(null);
  const optsKey = useDebouncedValue(JSON.stringify(opts), 120);
  const file = files[index] ?? null;
  const hasPanel = Boolean(renderPanel);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    decodeImage(file)
      .then((decoded) => {
        if (cancelled) return;
        setLoaded({ file, decoded, preview: makePreview(decoded, previewMax) });
        setError(null);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(errorText(e));
      });
    return () => {
      cancelled = true;
    };
  }, [file, previewMax]);

  useEffect(() => {
    const after = afterRef.current;
    const before = beforeRef.current;
    if (!loaded || !after || !before) return;
    let cancelled = false;
    const o = JSON.parse(optsKey) as Values;
    const work = document.createElement("canvas");
    let src: EditorSource | null = null;
    Promise.resolve()
      .then(() => {
        src =
          view === "detail"
            ? detailSource(loaded.decoded, focus)
            : { ...loaded.preview, fullWidth: loaded.decoded.width, fullHeight: loaded.decoded.height };
        return render(src, o, work);
      })
      .then(() => {
        if (cancelled || !src) return;
        after.width = work.width;
        after.height = work.height;
        context2d(after).drawImage(work, 0, 0);
        before.width = src.width;
        before.height = src.height;
        context2d(before).drawImage(src.image, 0, 0, src.width, src.height);
        setResult({ w: work.width, h: work.height, bw: src.width, bh: src.height });
        setPanel(hasPanel ? { before: readPixels(before), after: readPixels(after) } : null);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(errorText(e));
      });
    return () => {
      cancelled = true;
    };
  }, [loaded, optsKey, render, view, focus, hasPanel]);

  const formats: OutFormat[] = ["png", "jpeg", ...(support.webp === false ? [] : (["webp"] as OutFormat[])), ...(support.avif ? (["avif"] as OutFormat[]) : [])];
  const fmt: OutFormat = formats.includes(format) ? format : "png";
  const background = matte?.(opts) ?? "#ffffff";

  const renderFull = async (f: File): Promise<HTMLCanvasElement> => {
    const d = loaded && loaded.file === f ? loaded.decoded : await decodeImage(f);
    const c = document.createElement("canvas");
    await render({ image: d.image, width: d.width, height: d.height, scale: 1, fullWidth: d.width, fullHeight: d.height }, opts, c);
    return c;
  };
  const encodeFile = async (f: File) => encodeCanvas(await renderFull(f), fmt, quality / 100, background);
  const nameFor = (f: File) => outputName(f.name, suffix, FORMAT_EXT[fmt]);

  const openFiles = (fs: File[]) => {
    if (!fs.length) return;
    const same = sameFormat(fs[0].type, fs[0].name);
    setFormat(same === "jpeg" || same === "webp" ? same : "png");
    setLoaded(null);
    setResult(null);
    setPanel(null);
    setError(null);
    setIndex(0);
    setFiles(fs);
  };
  const clear = () => {
    setFiles([]);
    setIndex(0);
    setLoaded(null);
    setResult(null);
    setPanel(null);
    setError(null);
  };
  const step = (d: 1 | -1) => {
    setLoaded(null);
    setResult(null);
    setIndex((i) => (i + d + files.length) % files.length);
  };
  const copyImage = () => {
    if (!file) return;
    const png = renderFull(file).then((c) => encodeCanvas(c, "png"));
    copyPngToClipboard(png)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      })
      .catch((e: unknown) => setError(errorText(e)));
  };

  if (!file) {
    return (
      <div className="flex flex-col gap-4">
        <Dropzone
          accept={IMAGE_ACCEPT}
          multiple={multiple}
          allowPaste
          maxSizeMB={100}
          onFiles={openFiles}
          label={multiple ? "Drop images here or click to choose" : "Drop an image here or click to choose"}
          hint={IMAGE_HINT}
        />
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    );
  }

  const ready = loaded && loaded.file === file;
  const out = ready ? (outputSize?.(loaded.decoded.width, loaded.decoded.height, opts) ?? { width: loaded.decoded.width, height: loaded.decoded.height }) : null;
  const sameSize = result ? result.w === result.bw && result.h === result.bh : true;
  const effectiveMode: CompareMode = mode === "split" && !sameSize ? "after" : mode;
  const reset = resetValues ? { ...optDefaults, ...resetValues } : optDefaults;
  const isReset = Object.keys(reset).every((k) => JSON.stringify(reset[k]) === JSON.stringify(opts[k]));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              size="sm"
              aria-label="Compare"
              value={effectiveMode}
              onChange={setMode}
              options={
                compare === "split" && sameSize
                  ? [
                      { value: "split", label: "Before / after" },
                      { value: "after", label: "Result" },
                      { value: "before", label: "Original" },
                    ]
                  : [
                      { value: "after", label: "Result" },
                      { value: "before", label: "Original" },
                    ]
              }
            />
            {detailView && (
              <Segmented
                size="sm"
                aria-label="Preview zoom"
                value={view}
                onChange={setView}
                options={[
                  { value: "fit", label: "Fit" },
                  { value: "detail", label: "100%" },
                ]}
              />
            )}
            {files.length > 1 && (
              <span className="ml-auto flex items-center gap-1">
                <Button size="sm" variant="ghost" className="px-2" aria-label="Previous image" icon={<ChevronLeft />} onClick={() => step(-1)} />
                <span className="text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                  {index + 1} / {files.length}
                </span>
                <Button size="sm" variant="ghost" className="px-2" aria-label="Next image" icon={<ChevronRight />} onClick={() => step(1)} />
              </span>
            )}
          </div>
          <div className="relative flex min-h-[260px] items-center justify-center rounded-lg bg-[conic-gradient(#f4f4f5_25%,#fff_0_50%,#f4f4f5_0_75%,#fff_0)] bg-[length:20px_20px] p-2 dark:bg-[conic-gradient(#18181b_25%,#09090b_0_50%,#18181b_0_75%,#09090b_0)]">
            {ready ? (
              <CompareStage
                width={result?.w ?? loaded.preview.width}
                height={result?.h ?? loaded.preview.height}
                beforeWidth={result?.bw ?? loaded.preview.width}
                beforeHeight={result?.bh ?? loaded.preview.height}
                mode={effectiveMode}
                actualSize={view === "detail"}
                maxHeight={560}
                before={<canvas ref={beforeRef} aria-label="Original image" />}
                after={<canvas ref={afterRef} aria-label="Edited image" />}
              />
            ) : (
              <span className="flex items-center gap-2 text-sm text-zinc-500">
                <Spinner className="size-4" /> Opening image…
              </span>
            )}
          </div>
          {ready && view === "detail" && (
            <Navigator picture={loaded.preview} fullWidth={loaded.decoded.width} fullHeight={loaded.decoded.height} focus={focus} onFocus={setFocus} />
          )}
          {ready && view === "fit" && loaded.preview.scale < 1 && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Preview shown at {Math.round(loaded.preview.scale * 100)}% size{detailView ? "; switch to 100% to judge fine detail" : ""}. Downloads are processed at full resolution.
            </p>
          )}
          {panel && renderPanel?.(panel)}
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          <Card className="flex flex-col gap-4">
            <FieldsForm fields={options} values={opts} onChange={setOpt} columns={1} />
            {actions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {actions.map((a) => (
                  <Button key={a.label} size="sm" variant="outline" icon={a.icon} onClick={() => setAll(a.apply(opts))}>
                    {a.label}
                  </Button>
                ))}
              </div>
            )}
            <Button size="sm" variant="ghost" className="self-start" icon={<Undo2 />} onClick={() => setAll(reset)} disabled={isReset}>
              Reset adjustments
            </Button>
            {note && <div className="text-xs text-zinc-500 dark:text-zinc-400">{note}</div>}
          </Card>

          <Card className="flex flex-col gap-3">
            <Field label="Format">
              <Segmented value={fmt} onChange={setFormat} options={formats.map((f) => ({ value: f, label: FORMAT_LABEL[f] }))} />
            </Field>
            {isLossy(fmt) && (
              <Field label="Quality">
                <Slider value={quality} onChange={setQuality} min={10} max={100} format={(v) => `${v}%`} aria-label="Quality" />
              </Field>
            )}
            {ready && out && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {loaded.decoded.width} × {loaded.decoded.height} → {out.width} × {out.height} px · original {formatBytes(file.size)}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <DownloadButton
                size="md"
                variant="primary"
                label={files.length > 1 ? "Download this" : "Download"}
                filename={() => nameFor(file)}
                getBlob={() => encodeFile(file)}
                disabled={!ready}
              />
              <Button variant="outline" icon={copied ? <Check /> : <Copy />} onClick={copyImage} disabled={!ready}>
                {copied ? "Copied" : "Copy"}
              </Button>
              {files.length > 1 && (
                <DownloadButton
                  size="md"
                  label={`All ${files.length} (.zip)`}
                  filename="edited-images.zip"
                  getBlob={async () => {
                    const entries: { name: string; data: Blob }[] = [];
                    for (const f of files) entries.push({ name: nameFor(f), data: await encodeFile(f) });
                    return zipFiles(entries);
                  }}
                />
              )}
            </div>
            <Button variant="ghost" size="sm" className="self-start" icon={<RotateCcw />} onClick={clear}>
              {files.length > 1 ? "Choose other images" : "Choose another image"}
            </Button>
            {files.length > 1 && <p className="text-xs text-zinc-500 dark:text-zinc-400">The same settings apply to all {files.length} images.</p>}
          </Card>
        </div>
      </div>
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}
