"use client";

import { useEffect, useMemo, useState } from "react";
import { FileTool, num, numOrNull, str, type FieldDef, type FileResult, type ProcessContext, type Values } from "@/components/tool-kit";
import { Alert, Segmented, Spinner } from "@/components/ui";
import { useDebouncedValue } from "@/hooks/useClient";
import { formatBytes } from "@/lib/format";
import { canvasHasAlpha, context2d, createCanvas, drawScaled, encodeCanvas } from "@/features/image/_shared/image-p0-1/canvas";
import { CompareStage } from "@/features/image/_shared/image-p0-1/compare";
import { IMAGE_ACCEPT, decodeImage, describeImageFile, type Decoded } from "@/features/image/_shared/image-p0-1/decode";
import { FORMAT_EXT, FORMAT_LABEL, outputName, sameFormat, type OutFormat } from "@/features/image/_shared/image-p0-1/formats";
import { useEncodeSupport, type EncodeSupport } from "@/features/image/_shared/image-p0-1/hooks";
import {
  colorsToQuality,
  limitSize,
  percentSaved,
  pngSize,
  resolveFormat,
  resultNote,
  searchQuality,
  shrinkFor,
  type FormatChoice,
  type Settings,
} from "./logic";

const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function buildOptions(webp: boolean | null, avif: boolean | null): FieldDef[] {
  return [
    {
      type: "segmented",
      key: "mode",
      label: "Compress by",
      default: "quality",
      width: "full",
      options: [
        { value: "quality", label: "Quality" },
        { value: "target", label: "Target file size" },
      ],
    },
    {
      type: "slider",
      key: "quality",
      label: "Quality",
      default: 75,
      min: 10,
      max: 100,
      suffix: "%",
      showIf: (v) => v.mode !== "target",
      hint: "For JPG, WebP and AVIF. 70–85% usually looks the same as the original.",
    },
    {
      type: "number",
      key: "targetKB",
      label: "Maximum size per image",
      default: 200,
      min: 5,
      suffix: "KB",
      showIf: (v) => v.mode === "target",
      hint: "Each image gets the best quality that fits; it is scaled down only when needed.",
    },
    {
      type: "select",
      key: "format",
      label: "Output format",
      default: "auto",
      options: [
        { value: "auto", label: "Keep original format" },
        { value: "jpeg", label: "JPG" },
        ...(webp === false ? [] : [{ value: "webp", label: "WebP (smallest for photos)" }]),
        { value: "png", label: "PNG" },
        ...(avif ? [{ value: "avif", label: "AVIF" }] : []),
      ],
    },
    {
      type: "select",
      key: "pngColors",
      label: "PNG compression",
      default: "256",
      showIf: (v) => v.format === "auto" || v.format === "png",
      hint: "Only for PNG output. Fewer colors make smaller files.",
      options: [
        { value: "256", label: "256 colors (smallest, recommended)" },
        { value: "128", label: "128 colors" },
        { value: "64", label: "64 colors" },
        { value: "lossless", label: "Lossless (no color reduction)" },
      ],
    },
    {
      type: "number",
      key: "maxSide",
      label: "Limit longest side (optional)",
      default: null,
      min: 16,
      suffix: "px",
      optional: true,
      placeholder: "No limit",
      hint: "Shrinking big photos saves the most space, e.g. 2048 px for the web.",
    },
  ];
}

function settingsFrom(o: Values): Settings {
  const colors = str(o, "pngColors", "256");
  return {
    mode: str(o, "mode") === "target" ? "target" : "quality",
    quality: Math.min(100, Math.max(10, num(o, "quality", 75))) / 100,
    targetBytes: Math.max(5, num(o, "targetKB", 200)) * 1024,
    format: (str(o, "format", "auto") || "auto") as FormatChoice,
    pngColors: colors === "lossless" ? 0 : Math.max(2, Number(colors) || 256),
    maxSide: numOrNull(o, "maxSide"),
  };
}

interface Compressed {
  blob: Blob;
  format: OutFormat;
  width: number;
  height: number;
  kept: boolean;
  label: string;
  notes: (string | null)[];
  decoded: Decoded;
}

const checkAbort = (signal?: AbortSignal) => {
  if (signal?.aborted) throw new Error("Cancelled.");
};

/** PNG with a reduced palette (browser-image-compression's UPNG encoder, run without its CDN web worker). */
async function quantizePng(file: File, d: Decoded, canvas: HTMLCanvasElement, s: Settings, signal?: AbortSignal): Promise<{ blob: Blob; width: number; height: number }> {
  const imageCompression = (await import("browser-image-compression")).default;
  const useOriginal = d.via === "browser" && canvas.width === d.width && canvas.height === d.height;
  const src = useOriginal ? file : new File([await encodeCanvas(canvas, "png")], "image.png", { type: "image/png" });
  const out = await imageCompression(src, {
    fileType: "image/png",
    initialQuality: colorsToQuality(s.pngColors),
    maxSizeMB: s.mode === "target" ? s.targetBytes / 1_048_576 : Number.POSITIVE_INFINITY,
    alwaysKeepResolution: s.mode !== "target",
    maxIteration: s.mode === "target" ? 12 : 1,
    useWebWorker: false,
    signal,
  });
  const size = pngSize(new Uint8Array(await out.slice(0, 24).arrayBuffer())) ?? { width: canvas.width, height: canvas.height };
  return { blob: out, ...size };
}

/** Decoded images per file, so preview updates don't decode again (HEIC conversion is slow). */
const decodeCache = new WeakMap<File, Promise<Decoded>>();
function decodeCached(file: File): Promise<Decoded> {
  let p = decodeCache.get(file);
  if (!p) {
    p = decodeImage(file);
    decodeCache.set(file, p);
    p.catch(() => decodeCache.delete(file));
  }
  return p;
}

async function compressOne(file: File, s: Settings, support: EncodeSupport, signal?: AbortSignal): Promise<Compressed> {
  const d = await decodeCached(file);
  checkAbort(signal);
  const lim = limitSize(d.width, d.height, s.maxSide);
  let canvas = drawScaled(d, lim.width, lim.height);
  const inputIsJpeg = sameFormat(file.type, file.name) === "jpeg";
  const transparent = !inputIsJpeg && canvasHasAlpha(canvas);
  const { format, note } = resolveFormat(file.type, file.name, s.format, support, transparent);
  const notes: (string | null)[] = [note];
  if (format === "jpeg" && transparent) notes.push("transparent areas filled with white");
  const keepable = sameFormat(file.type, file.name) === format && d.via === "browser" && !lim.resized;

  if (s.mode === "target" && keepable && file.size <= s.targetBytes) {
    return { blob: file, format, width: d.width, height: d.height, kept: true, label: FORMAT_LABEL[format], notes: ["already under the target, original kept"], decoded: d };
  }

  let blob: Blob;
  let label: string;
  let outW = canvas.width;
  let outH = canvas.height;
  if (format === "png") {
    if (s.pngColors > 0) {
      const r = await quantizePng(file, d, canvas, s, signal);
      blob = r.blob;
      label = `PNG, ${s.pngColors} colors`;
      if (r.width !== canvas.width) notes.push("scaled down to reach the target");
      outW = r.width;
      outH = r.height;
    } else {
      blob = await encodeCanvas(canvas, "png");
      label = "PNG, lossless";
      for (let round = 0; s.mode === "target" && blob.size > s.targetBytes && round < 8; round++) {
        checkAbort(signal);
        const next = shrinkFor(blob.size, s.targetBytes, canvas.width, canvas.height);
        canvas = drawScaled({ image: canvas, width: canvas.width, height: canvas.height }, next.width, next.height);
        blob = await encodeCanvas(canvas, "png");
        if (round === 0) notes.push("scaled down to reach the target");
      }
      outW = canvas.width;
      outH = canvas.height;
    }
  } else if (s.mode === "quality") {
    blob = await encodeCanvas(canvas, format, s.quality);
    label = `${FORMAT_LABEL[format]} ${Math.round(s.quality * 100)}%`;
  } else {
    let found: { blob: Blob; q: number } | null = null;
    for (let round = 0; round < 6 && !found; round++) {
      checkAbort(signal);
      const c = canvas;
      const r = await searchQuality((q) => encodeCanvas(c, format, q).then((b) => ({ size: b.size, data: b })), s.targetBytes);
      if (r) {
        found = { blob: r.data, q: r.q };
        break;
      }
      const smallest = await encodeCanvas(c, format, 0.05);
      if (round === 5) {
        found = { blob: smallest, q: 0.05 };
        notes.push(`couldn't reach ${formatBytes(s.targetBytes)}`);
        break;
      }
      const next = shrinkFor(smallest.size, s.targetBytes, c.width, c.height);
      canvas = drawScaled({ image: c, width: c.width, height: c.height }, next.width, next.height);
      if (round === 0) notes.push("scaled down to reach the target");
    }
    blob = found?.blob ?? (await encodeCanvas(canvas, format, 0.05));
    label = `${FORMAT_LABEL[format]} ${Math.round((found?.q ?? 0.05) * 100)}%`;
    outW = canvas.width;
    outH = canvas.height;
  }

  if (s.mode === "target" && blob.size > s.targetBytes && !notes.some((n) => n?.startsWith("couldn't"))) notes.push(`couldn't reach ${formatBytes(s.targetBytes)}`);

  // Re-encoding an already well-compressed file can make it bigger; keep the original then.
  if (keepable && outW === d.width && outH === d.height && blob.size >= file.size) {
    return { blob: file, format, width: d.width, height: d.height, kept: true, label, notes: ["already optimized, original kept"], decoded: d };
  }
  return { blob, format, width: outW, height: outH, kept: false, label, notes, decoded: d };
}

interface PreviewState {
  before: string;
  after: string;
  result: Compressed;
}

/** Live before/after preview of the first image with the current settings. */
function CompressPreview({ file, opts, support }: { file: File; opts: Values; support: EncodeSupport }) {
  const key = useDebouncedValue(JSON.stringify(opts), 450);
  const [state, setState] = useState<PreviewState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<"fit" | "actual">("fit");

  useEffect(() => {
    let cancelled = false;
    const urls: string[] = [];
    const ac = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await compressOne(file, settingsFrom(JSON.parse(key) as Values), support, ac.signal);
        let beforeBlob: Blob = file;
        if (r.decoded.via !== "browser") {
          const c = createCanvas(r.decoded.width, r.decoded.height);
          context2d(c).drawImage(r.decoded.image, 0, 0, r.decoded.width, r.decoded.height);
          beforeBlob = await encodeCanvas(c, "png");
        }
        if (cancelled) return;
        const before = URL.createObjectURL(beforeBlob);
        const after = URL.createObjectURL(r.blob);
        urls.push(before, after);
        setState({ before, after, result: r });
        setError(null);
      } catch (e) {
        if (!cancelled) setError(errorText(e));
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 30);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      ac.abort();
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [file, key, support]);

  const r = state?.result;
  const pct = r ? percentSaved(file.size, r.blob.size) : 0;

  return (
    <div className="flex flex-col gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Preview <span className="font-normal text-zinc-500">· {file.name}</span>
        </p>
        <div className="flex items-center gap-2">
          {busy && <Spinner className="size-4" />}
          <Segmented
            size="sm"
            aria-label="Preview zoom"
            value={view}
            onChange={setView}
            options={[
              { value: "fit", label: "Fit" },
              { value: "actual", label: "100%" },
            ]}
          />
        </div>
      </div>
      {state && r ? (
        <>
          <CompareStage
            width={r.width}
            height={r.height}
            mode="split"
            actualSize={view === "actual"}
            maxHeight={420}
            beforeLabel="Original"
            afterLabel="Compressed"
            // eslint-disable-next-line @next/next/no-img-element
            before={<img src={state.before} alt="Original" draggable={false} />}
            // eslint-disable-next-line @next/next/no-img-element
            after={<img src={state.after} alt="Compressed result" draggable={false} />}
          />
          <p className="text-sm text-zinc-700 dark:text-zinc-300">
            <span className="tabular-nums">{formatBytes(file.size)}</span> →{" "}
            <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{formatBytes(r.blob.size)}</span>{" "}
            <span className={pct >= 0.5 ? "text-emerald-700 dark:text-emerald-400" : "text-zinc-500"}>
              ({r.kept ? "original kept" : Math.abs(pct) < 0.5 ? "same size" : pct > 0 ? `${Math.round(pct)}% smaller` : `${Math.round(-pct)}% larger`})
            </span>
            <span className="text-zinc-500">
              {" "}
              · {r.width} × {r.height} · {r.label}
              {r.notes.filter(Boolean).length ? ` · ${r.notes.filter(Boolean).join(" · ")}` : ""}
            </span>
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Drag across the image to compare. Use 100% to inspect fine detail at actual size.</p>
        </>
      ) : (
        <div className="flex h-32 items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-200 text-sm text-zinc-500 dark:border-zinc-800">
          {error ? null : (
            <>
              <Spinner className="size-4" /> Compressing a preview…
            </>
          )}
        </div>
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}

export default function ImageCompressor() {
  const support = useEncodeSupport();
  const { webp, avif } = support;
  const options = useMemo(() => buildOptions(webp, avif), [webp, avif]);

  const process = async (files: File[], o: Values, ctx: ProcessContext): Promise<FileResult[]> => {
    const s = settingsFrom(o);
    const out: FileResult[] = [];
    for (let i = 0; i < files.length; i++) {
      if (ctx.signal.aborted) throw new Error("Cancelled.");
      const f = files[i];
      ctx.onProgress((i / files.length) * 100, `Compressing ${f.name} (${i + 1} of ${files.length})`);
      await new Promise((r) => setTimeout(r, 0));
      let r: Compressed;
      try {
        r = await compressOne(f, s, support, ctx.signal);
      } catch (e) {
        throw new Error(`${f.name}: ${errorText(e)}`);
      }
      out.push({
        name: r.kept ? f.name : outputName(f.name, "-compressed", FORMAT_EXT[r.format]),
        blob: r.blob,
        note: resultNote({ before: formatBytes(f.size), pct: percentSaved(f.size, r.blob.size), width: r.width, height: r.height, label: r.label, extra: r.notes }),
      });
    }
    ctx.onProgress(100, "Done");
    return out;
  };

  return (
    <FileTool
      accept={IMAGE_ACCEPT}
      multiple
      maxSizeMB={100}
      options={options}
      storageKey="image-compressor"
      process={process}
      describeFile={describeImageFile}
      actionLabel="Compress images"
      zipName="compressed-images.zip"
      dropLabel="Drop images here or click to choose"
      dropHint="JPG, PNG, WebP, AVIF, HEIC, GIF, BMP or TIFF. Add as many as you like."
      renderOptionsExtra={(files, o) => (files[0] ? <CompressPreview file={files[0]} opts={o} support={support} /> : null)}
    />
  );
}
