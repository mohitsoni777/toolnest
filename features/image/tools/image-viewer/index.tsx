"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Grid3x3,
  ImagePlus,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  Scan,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Alert, Button, Card, CopyButton, Dropzone, KeyValueList, Segmented, SectionTitle, Spinner } from "@/components/ui";
import { DownloadButton } from "@/components/ui/actions";
import { useAfterMount } from "@/hooks/useClient";
import { cn } from "@/lib/cn";
import { formatBytes } from "@/lib/format";
import { canvasHasAlpha, context2d, copyPngToClipboard, createCanvas, encodeCanvas } from "@/features/image/_shared/image-p0-1/canvas";
import { IMAGE_ACCEPT, IMAGE_HINT, decodeImage, type Decoded } from "@/features/image/_shared/image-p0-1/decode";
import { mapLinks, summarize, toDms, type PhotoSummary, type Tags } from "@/features/image/_shared/image-p0-1/exif";
import { FORMAT_EXT, aspectLabel, inputFormatLabel, outputName, sameFormat, type OutFormat } from "@/features/image/_shared/image-p0-1/formats";
import { useElementSize, useEncodeSupport } from "@/features/image/_shared/image-p0-1/hooks";
import {
  GRID_MIN_ZOOM,
  clampCenter,
  clampZoom,
  fitView,
  panBy,
  pixelAt,
  rotatedSize,
  stepZoom,
  toHex,
  trig,
  turn,
  visibleRange,
  zoomAt,
  zoomLabel,
  type QuarterTurns,
  type View,
} from "./logic";

type Bg = "checker" | "light" | "dark";
type Pan = { zoom: number; cx: number; cy: number };
interface Px {
  x: number;
  y: number;
  rgba: [number, number, number, number] | null;
}
interface FileInfo {
  modified: string;
  summary: PhotoSummary | null;
  extra: { label: string; value: string }[];
}

const BG_CLASS: Record<Bg, string> = {
  checker:
    "bg-[conic-gradient(#f4f4f5_25%,#fff_0_50%,#f4f4f5_0_75%,#fff_0)] bg-[length:20px_20px] dark:bg-[conic-gradient(#18181b_25%,#09090b_0_50%,#18181b_0_75%,#09090b_0)]",
  light: "bg-white",
  dark: "bg-zinc-950",
};

const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

function drawView(canvas: HTMLCanvasElement, d: Decoded, v: View, W: number, H: number, grid: boolean) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const bw = Math.max(1, Math.round(W * dpr));
  const bh = Math.max(1, Math.round(H * dpr));
  if (canvas.width !== bw) canvas.width = bw;
  if (canvas.height !== bh) canvas.height = bh;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, bw, bh);
  const [c, s] = trig(v.rot);
  const z = v.zoom * dpr;
  ctx.setTransform(z * c, z * s, -z * s, z * c, bw / 2 - z * (c * v.cx - s * v.cy), bh / 2 - z * (s * v.cx + c * v.cy));
  // Smooth when shrinking; show crisp square pixels when zoomed in.
  ctx.imageSmoothingEnabled = v.zoom < 2;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(d.image, 0, 0, d.width, d.height);
  if (grid && v.zoom >= GRID_MIN_ZOOM) {
    const r = visibleRange(v, W, H, d.width, d.height);
    ctx.beginPath();
    for (let x = r.x0; x <= r.x1; x++) {
      ctx.moveTo(x, r.y0);
      ctx.lineTo(x, r.y1);
    }
    for (let y = r.y0; y <= r.y1; y++) {
      ctx.moveTo(r.x0, y);
      ctx.lineTo(r.x1, y);
    }
    ctx.lineWidth = 1 / z;
    ctx.strokeStyle = "rgba(128,128,128,0.65)";
    ctx.stroke();
  }
}

/** The image turned by quarter turns, at full resolution. */
function renderRotated(d: Decoded, rot: QuarterTurns): HTMLCanvasElement {
  const size = rotatedSize(d.width, d.height, rot);
  const out = createCanvas(size.w, size.h);
  const ctx = context2d(out);
  ctx.translate(size.w / 2, size.h / 2);
  ctx.rotate((rot * Math.PI) / 2);
  ctx.drawImage(d.image, -d.width / 2, -d.height / 2);
  return out;
}

function IconButton({ label, onClick, children, pressed, disabled }: { label: string; onClick: () => void; children: ReactNode; pressed?: boolean; disabled?: boolean }) {
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn("px-2", pressed && "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-white")}
    >
      {children}
    </Button>
  );
}

function Swatch({ rgba }: { rgba: [number, number, number, number] }) {
  return (
    <span
      aria-hidden
      className="inline-block size-3.5 shrink-0 rounded-sm border border-zinc-300 align-[-2px] dark:border-zinc-600"
      style={{ background: `rgba(${rgba[0]},${rgba[1]},${rgba[2]},${rgba[3] / 255})` }}
    />
  );
}

function pixelText(p: Px): string {
  if (!p.rgba) return `x ${p.x}, y ${p.y}`;
  const [r, g, b, a] = p.rgba;
  return `x ${p.x}, y ${p.y} · ${toHex(r, g, b)} · rgb(${r}, ${g}, ${b})${a < 255 ? ` · alpha ${Math.round((a / 255) * 100)}%` : ""}`;
}

/** Button-styled file picker for opening more images without leaving the viewer. */
function OpenButton({ onFiles }: { onFiles: (files: File[]) => void }) {
  return (
    <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-800 transition-colors focus-within:ring-2 focus-within:ring-blue-500/50 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900">
      <ImagePlus className="size-4" aria-hidden />
      Open other images
      <input
        type="file"
        multiple
        accept={IMAGE_ACCEPT}
        className="sr-only"
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (list.length) onFiles(list);
        }}
      />
    </label>
  );
}

function InfoPanel({ file, decoded, hasAlpha, info }: { file: File; decoded: Decoded | null; hasAlpha: boolean | null; info: FileInfo | null }) {
  const s = info?.summary;
  const base = [
    { label: "File name", value: <span className="break-all">{file.name}</span> },
    { label: "Format", value: `${inputFormatLabel(file.type, file.name)}${file.type ? ` (${file.type})` : ""}` },
    { label: "File size", value: formatBytes(file.size) },
    ...(decoded
      ? [
          { label: "Dimensions", value: `${decoded.width.toLocaleString("en-US")} × ${decoded.height.toLocaleString("en-US")} px` },
          { label: "Megapixels", value: `${Math.round((decoded.width * decoded.height) / 10_000) / 100} MP` },
          { label: "Aspect ratio", value: aspectLabel(decoded.width, decoded.height) },
        ]
      : []),
    ...(hasAlpha !== null ? [{ label: "Transparency", value: hasAlpha ? "Yes (has transparent pixels)" : "No" }] : []),
    ...(info?.modified ? [{ label: "Last modified", value: info.modified }] : []),
    ...(decoded && decoded.via !== "browser"
      ? [{ label: "Decoding", value: decoded.via === "svg" ? "SVG drawn at its viewBox size" : `Converted for display (${decoded.via.toUpperCase()})` }]
      : []),
  ];
  const photo: { label: string; value: ReactNode }[] = [];
  if (s) {
    if (s.camera) photo.push({ label: "Camera", value: s.camera });
    if (s.lens) photo.push({ label: "Lens", value: s.lens });
    const exp = [s.exposure, s.aperture, s.iso].filter(Boolean).join(" · ");
    if (exp) photo.push({ label: "Exposure", value: exp });
    if (s.focalLength) photo.push({ label: "Focal length", value: s.focalLength });
    if (s.taken) photo.push({ label: "Date taken", value: s.taken });
    if (s.profile || s.colorSpace) photo.push({ label: "Color", value: [s.profile, s.colorSpace].filter(Boolean).join(" · ") });
    if (s.dpi) photo.push({ label: "Resolution", value: s.dpi });
    if (s.software) photo.push({ label: "Software", value: s.software });
    if (s.gps) {
      const links = mapLinks(s.gps);
      photo.push({
        label: "Location",
        value: (
          <span>
            {toDms(s.gps.lat, "lat")}, {toDms(s.gps.lon, "lon")}{" "}
            <a className="whitespace-nowrap text-blue-600 underline-offset-2 hover:underline dark:text-blue-400" href={links.osm} target="_blank" rel="noopener noreferrer">
              Open map
            </a>
          </span>
        ),
      });
    }
  }
  for (const x of info?.extra ?? []) photo.push(x);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card>
        <SectionTitle>Image info</SectionTitle>
        <KeyValueList items={base} />
      </Card>
      <Card>
        <SectionTitle>Metadata</SectionTitle>
        {!info ? (
          <p className="flex items-center gap-2 text-sm text-zinc-500">
            <Spinner className="size-4" /> Reading metadata…
          </p>
        ) : photo.length ? (
          <KeyValueList items={photo} />
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">No camera (EXIF) metadata found in this file.</p>
        )}
        {s?.gps && (
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">This photo stores the location where it was taken. Remove metadata before sharing it publicly.</p>
        )}
        <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
          See every tag, or strip them, with the{" "}
          {/* Tools use plain links (next/link isn't available inside tool components). */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="text-blue-600 underline-offset-2 hover:underline dark:text-blue-400" href="/image/image-metadata-viewer">
            Image Metadata Viewer
          </a>
          .
        </p>
      </Card>
    </div>
  );
}

interface WorkspaceProps {
  file: File;
  position: number;
  count: number;
  onStep: (d: 1 | -1) => void;
  onReplace: (files: File[]) => void;
}

function Workspace({ file, position, count, onStep, onReplace }: WorkspaceProps) {
  const [decoded, setDecoded] = useState<Decoded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pan, setPan] = useState<Pan | null>(null);
  const [rot, setRot] = useState<QuarterTurns>(0);
  const [fitUp, setFitUp] = useState(false);
  const [grid, setGrid] = useState(true);
  const [bg, setBg] = useState<Bg>("checker");
  const [hover, setHover] = useState<Px | null>(null);
  const [picked, setPicked] = useState<Px | null>(null);
  const [hasAlpha, setHasAlpha] = useState<boolean | null>(null);
  const [info, setInfo] = useState<FileInfo | null>(null);
  const [isFull, setIsFull] = useState(false);
  const [canFull, setCanFull] = useState(false);
  const [copied, setCopied] = useState(false);
  const [stageRef, stage, stageEl] = useElementSize<HTMLDivElement>();
  const support = useEncodeSupport();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pixelRef = useRef<CanvasRenderingContext2D | null>(null);
  const gesture = useRef<{ pts: Map<number, { x: number; y: number }>; moved: boolean; down: { x: number; y: number } | null; pinch: { dist: number; mid: { x: number; y: number }; view: View } | null } | null>(null);

  const W = stage.width;
  const H = stage.height;
  const base = decoded && W > 0 && H > 0 ? fitView(decoded.width, decoded.height, rot, W, H, fitUp ? Infinity : 1) : null;
  const v: View | null = base ? (pan ? { ...pan, rot } : base) : null;
  const latest = useRef<{ base: View | null; rot: QuarterTurns; decoded: Decoded | null }>({ base: null, rot: 0, decoded: null });
  useEffect(() => {
    latest.current = { base, rot, decoded };
  });

  // Decode the image and prepare a copy for reading pixel colors.
  useEffect(() => {
    let cancelled = false;
    decodeImage(file)
      .then((d) => {
        if (cancelled) return;
        setDecoded(d);
        try {
          const c = createCanvas(d.width, d.height);
          const ctx = context2d(c, true);
          ctx.drawImage(d.image, 0, 0, d.width, d.height);
          pixelRef.current = ctx;
          setHasAlpha(canvasHasAlpha(c));
        } catch {
          // Some browsers block reading pixels of SVG images; viewing still works.
          pixelRef.current = null;
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(errorText(e));
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  // Read camera metadata (exifr is loaded only when needed).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const modified = new Date(file.lastModified).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
      let summary: PhotoSummary | null = null;
      const extra: { label: string; value: string }[] = [];
      try {
        const exifr = (await import("exifr")).default;
        const raw: unknown = await exifr.parse(file, { tiff: true, exif: true, gps: true, xmp: true, icc: true, iptc: true, ihdr: true, mergeOutput: true });
        if (raw && typeof raw === "object") {
          const t = raw as Tags;
          const s = summarize(t);
          if (Object.values(s).some((x) => x !== null)) summary = s;
          if (typeof t.BitDepth === "number") extra.push({ label: "Bit depth", value: `${t.BitDepth}-bit${typeof t.ColorType === "string" ? `, ${t.ColorType}` : ""}` });
        }
      } catch {
        // Formats exifr can't read (GIF, BMP, SVG, WebP) simply have no camera metadata here.
      }
      if (!cancelled) setInfo({ modified, summary, extra });
    })();
    return () => {
      cancelled = true;
    };
  }, [file]);

  const zoom = v?.zoom ?? 0;
  const cx = v?.cx ?? 0;
  const cy = v?.cy ?? 0;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !decoded || zoom <= 0 || W <= 0 || H <= 0) return;
    drawView(canvas, decoded, { zoom, cx, cy, rot }, W, H, grid);
  }, [decoded, zoom, cx, cy, rot, W, H, grid]);

  // Wheel / trackpad zoom around the pointer (needs a non-passive listener to stop page scrolling).
  useEffect(() => {
    if (!stageEl) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = stageEl.getBoundingClientRect();
      const sx = e.clientX - r.left;
      const sy = e.clientY - r.top;
      const unit = e.deltaMode === 1 ? 0.05 : e.deltaMode === 2 ? 1 : 0.0015;
      const factor = Math.exp(-e.deltaY * unit * (e.ctrlKey ? 4 : 1));
      setPan((prev) => {
        const { base: b, rot: rr, decoded: d } = latest.current;
        if (!b || !d) return prev;
        const cur: View = prev ? { ...prev, rot: rr } : b;
        const next = clampCenter(zoomAt(cur, r.width, r.height, sx, sy, cur.zoom * factor), d.width, d.height);
        return { zoom: next.zoom, cx: next.cx, cy: next.cy };
      });
    };
    stageEl.addEventListener("wheel", onWheel, { passive: false });
    return () => stageEl.removeEventListener("wheel", onWheel);
  }, [stageEl]);

  useAfterMount(() => setCanFull(Boolean(document.fullscreenEnabled)));
  useEffect(() => {
    const onFs = () => setIsFull(document.fullscreenElement !== null && document.fullscreenElement === wrapRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const commit = (next: View) => {
    if (!decoded) return;
    const c = clampCenter(next, decoded.width, decoded.height);
    setPan({ zoom: c.zoom, cx: c.cx, cy: c.cy });
  };
  const zoomCenter = (z: number) => v && commit(zoomAt(v, W, H, W / 2, H / 2, clampZoom(z)));
  const panStep = (dx: number, dy: number) => v && commit(panBy(v, dx, dy));
  const fit = () => {
    setPan(null);
    setFitUp(true);
  };
  const rotate = (by: 1 | -1) => setRot((r) => turn(r, by));
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else wrapRef.current?.requestFullscreen().catch(() => setError("The browser blocked fullscreen mode."));
  };

  const readPixel = (sx: number, sy: number): Px | null => {
    if (!v || !decoded) return null;
    const p = pixelAt(v, W, H, sx, sy, decoded.width, decoded.height);
    if (!p) return null;
    const ctx = pixelRef.current;
    if (!ctx) return { ...p, rgba: null };
    try {
      const d = ctx.getImageData(p.x, p.y, 1, 1).data;
      return { ...p, rgba: [d[0], d[1], d[2], d[3]] };
    } catch {
      return { ...p, rgba: null };
    }
  };

  const local = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const g = (gesture.current ??= { pts: new Map(), moved: false, down: null, pinch: null });
    const pt = local(e);
    g.pts.set(e.pointerId, pt);
    if (g.pts.size === 1) {
      g.moved = false;
      g.down = pt;
      g.pinch = null;
    } else if (g.pts.size === 2 && v) {
      const [a, b] = [...g.pts.values()];
      g.pinch = { dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, view: v };
      g.moved = true;
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const pt = local(e);
    const g = gesture.current;
    const prevPt = g?.pts.get(e.pointerId);
    if (g && prevPt && decoded) {
      g.pts.set(e.pointerId, pt);
      if (g.pts.size >= 2 && g.pinch) {
        const [a, b] = [...g.pts.values()];
        const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const zoomed = zoomAt(g.pinch.view, W, H, g.pinch.mid.x, g.pinch.mid.y, g.pinch.view.zoom * (dist / g.pinch.dist));
        commit(panBy(zoomed, mid.x - g.pinch.mid.x, mid.y - g.pinch.mid.y));
      } else if (g.pts.size === 1) {
        if (!g.moved && g.down && Math.hypot(pt.x - g.down.x, pt.y - g.down.y) > 4) g.moved = true;
        if (g.moved) {
          const dx = pt.x - prevPt.x;
          const dy = pt.y - prevPt.y;
          setPan((prev) => {
            const cur: View | null = prev ? { ...prev, rot } : base;
            if (!cur) return prev;
            const next = clampCenter(panBy(cur, dx, dy), decoded.width, decoded.height);
            return { zoom: next.zoom, cx: next.cx, cy: next.cy };
          });
        }
      }
    }
    if (e.pointerType !== "touch") setHover(readPixel(pt.x, pt.y));
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const wasTap = g.pts.size === 1 && !g.moved && g.pts.has(e.pointerId);
    g.pts.delete(e.pointerId);
    if (g.pts.size < 2) g.pinch = null;
    if (g.pts.size === 1) {
      // Continue as a one-finger drag from where the remaining finger is.
      g.moved = true;
    }
    if (wasTap) {
      const pt = local(e);
      setPicked(readPixel(pt.x, pt.y));
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 200 : 50;
    const keys: Record<string, () => void> = {
      "+": () => zoomCenter(stepZoom(zoom, 1)),
      "=": () => zoomCenter(stepZoom(zoom, 1)),
      "-": () => zoomCenter(stepZoom(zoom, -1)),
      _: () => zoomCenter(stepZoom(zoom, -1)),
      "0": fit,
      "1": () => zoomCenter(1),
      ArrowLeft: () => panStep(step, 0),
      ArrowRight: () => panStep(-step, 0),
      ArrowUp: () => panStep(0, step),
      ArrowDown: () => panStep(0, -step),
      r: () => rotate(1),
      R: () => rotate(-1),
      g: () => setGrid((x) => !x),
      f: () => canFull && toggleFull(),
      "[": () => count > 1 && onStep(-1),
      "]": () => count > 1 && onStep(1),
    };
    const fn = keys[e.key];
    if (fn && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      fn();
    }
  };

  const copyImage = () => {
    if (!decoded) return;
    const png = Promise.resolve().then(() => encodeCanvas(renderRotated(decoded, rot), "png"));
    copyPngToClipboard(png)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      })
      .catch((e: unknown) => setError(errorText(e)));
  };

  const same = sameFormat(file.type, file.name);
  const outFormat: OutFormat = same === "jpeg" || (same === "webp" && support.webp) ? same : "png";
  const downloadName = rot === 0 ? file.name : outputName(file.name, "-rotated", FORMAT_EXT[outFormat]);
  const getDownload = async (): Promise<Blob> => {
    if (rot === 0 || !decoded) return file;
    return encodeCanvas(renderRotated(decoded, rot), outFormat, 0.92);
  };

  const gridAvailable = zoom >= GRID_MIN_ZOOM;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div
          ref={wrapRef}
          className={cn(
            "flex min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900",
            isFull && "h-screen rounded-none border-0",
          )}
        >
          <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200 px-2 py-1.5 dark:border-zinc-800">
            {count > 1 && (
              <>
                <IconButton label="Previous image ([)" onClick={() => onStep(-1)}>
                  <ChevronLeft />
                </IconButton>
                <span className="px-1 text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                  {position + 1} / {count}
                </span>
                <IconButton label="Next image (])" onClick={() => onStep(1)}>
                  <ChevronRight />
                </IconButton>
                <span className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-800" />
              </>
            )}
            <IconButton label="Zoom out (−)" onClick={() => zoomCenter(stepZoom(zoom, -1))} disabled={!v}>
              <ZoomOut />
            </IconButton>
            <span className="min-w-[3.25rem] text-center text-xs font-medium tabular-nums text-zinc-700 dark:text-zinc-300" aria-live="polite">
              {v ? zoomLabel(zoom) : "—"}
            </span>
            <IconButton label="Zoom in (+)" onClick={() => zoomCenter(stepZoom(zoom, 1))} disabled={!v}>
              <ZoomIn />
            </IconButton>
            <Button size="sm" variant="ghost" onClick={fit} disabled={!v} title="Fit to window (0)">
              Fit
            </Button>
            <Button size="sm" variant="ghost" onClick={() => zoomCenter(1)} disabled={!v} title="Actual size, 100% (1)">
              1:1
            </Button>
            <span className="mx-1 h-5 w-px bg-zinc-200 dark:bg-zinc-800" />
            <IconButton label="Rotate left (Shift+R)" onClick={() => rotate(-1)}>
              <RotateCcw />
            </IconButton>
            <IconButton label="Rotate right (R)" onClick={() => rotate(1)}>
              <RotateCw />
            </IconButton>
            <IconButton label={gridAvailable ? "Pixel grid (G)" : "Pixel grid (G) — shows at 600% zoom and above"} pressed={grid} onClick={() => setGrid((x) => !x)}>
              <Grid3x3 />
            </IconButton>
            <Segmented
              size="sm"
              aria-label="Background"
              value={bg}
              onChange={setBg}
              options={[
                { value: "checker", label: "Grid" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
            {canFull && (
              <IconButton label={isFull ? "Exit fullscreen (F)" : "Fullscreen (F)"} onClick={toggleFull}>
                {isFull ? <Minimize /> : <Maximize />}
              </IconButton>
            )}
          </div>

          <div
            ref={stageRef}
            tabIndex={0}
            role="application"
            aria-label="Image view. Drag to pan, scroll or pinch to zoom, click a pixel to pick its color."
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => setHover(null)}
            className={cn(
              "relative touch-none select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500/50",
              "cursor-grab active:cursor-grabbing",
              BG_CLASS[bg],
              isFull ? "min-h-0 flex-1" : "h-[60vh] min-h-[320px] max-h-[720px]",
            )}
          >
            <canvas ref={canvasRef} className="absolute inset-0 size-full" />
            {!decoded && !error && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-zinc-500">
                <Spinner /> Opening image…
              </div>
            )}
          </div>

          <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-200 px-3 py-2 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            {decoded && (
              <span className="tabular-nums">
                {decoded.width.toLocaleString("en-US")} × {decoded.height.toLocaleString("en-US")} px
              </span>
            )}
            <span className="flex min-w-0 items-center gap-1.5 tabular-nums">
              {hover ? (
                <>
                  {hover.rgba && <Swatch rgba={hover.rgba} />}
                  {pixelText(hover)}
                </>
              ) : (
                <span className="text-zinc-400">Point at the image to read pixel colors · click to pick one</span>
              )}
            </span>
            {picked?.rgba && (
              <span className="ml-auto flex items-center gap-1.5">
                <span className="text-zinc-500">Picked</span>
                <Swatch rgba={picked.rgba} />
                <span className="font-mono text-zinc-800 dark:text-zinc-200">{toHex(picked.rgba[0], picked.rgba[1], picked.rgba[2])}</span>
                <CopyButton text={toHex(picked.rgba[0], picked.rgba[1], picked.rgba[2])} size="sm" variant="ghost" label="Copy" />
              </span>
            )}
          </div>
        </div>

        <InfoPanel file={file} decoded={decoded} hasAlpha={hasAlpha} info={info} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" icon={copied ? <Check /> : <Copy />} onClick={copyImage} disabled={!decoded}>
          {copied ? "Copied" : "Copy image"}
        </Button>
        <DownloadButton
          size="md"
          variant="primary"
          icon={<Download />}
          label={rot === 0 ? "Download" : "Download rotated"}
          filename={downloadName}
          getBlob={getDownload}
          disabled={!decoded}
        />
        <OpenButton onFiles={onReplace} />
      </div>
      <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-zinc-500 dark:text-zinc-400">
        <Scan className="size-3.5" aria-hidden /> Shortcuts (click the image first): + / − zoom · 0 fit · 1 actual size · arrows pan · R rotate · G pixel grid
        {canFull ? " · F fullscreen" : ""}
        {count > 1 ? " · [ ] previous / next" : ""}
      </p>
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}

export default function ImageViewer() {
  const [files, setFiles] = useState<File[]>([]);
  const [index, setIndex] = useState(0);
  const open = (fs: File[]) => {
    if (!fs.length) return;
    setFiles(fs);
    setIndex(0);
  };
  if (files.length === 0) {
    return (
      <Dropzone
        accept={IMAGE_ACCEPT}
        multiple
        allowPaste
        maxSizeMB={200}
        onFiles={open}
        label="Drop images here or click to choose"
        hint={IMAGE_HINT}
      />
    );
  }
  const file = files[Math.min(index, files.length - 1)];
  return (
    <Workspace
      key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
      file={file}
      position={index}
      count={files.length}
      onStep={(d) => setIndex((i) => (i + d + files.length) % files.length)}
      onReplace={open}
    />
  );
}
