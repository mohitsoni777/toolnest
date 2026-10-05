"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Alert, Button, Card, Dropzone, Field, Segmented, Slider } from "@/components/ui";
import { DownloadButton } from "@/components/ui/actions";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { useDebouncedValue } from "@/hooks/useClient";
import { baseName, canvasToBlob, loadImage } from "@/lib/files";
import { zipFiles } from "@/lib/zip";
import { formatBytes } from "@/lib/format";
import { FieldsForm, defaultValues, type FieldDef, type Values } from "./fields";

export type ImageFormat = "png" | "jpeg" | "webp";

export interface ImageToolProps {
  options?: FieldDef[];
  /**
   * Draw the result. Set canvas.width/height yourself, then draw.
   * Runs for the live preview and again for each download.
   */
  render: (source: HTMLImageElement, options: Values, canvas: HTMLCanvasElement) => void | Promise<void>;
  formats?: ImageFormat[];
  defaultFormat?: ImageFormat;
  /** Allow several images; settings apply to all, download as .zip. */
  multiple?: boolean;
  accept?: string;
  storageKey?: string;
  /** Suffix added to downloaded names, e.g. "-resized". */
  suffix?: string;
}

const MIME: Record<ImageFormat, string> = { png: "image/png", jpeg: "image/jpeg", webp: "image/webp" };
const EXT: Record<ImageFormat, string> = { png: "png", jpeg: "jpg", webp: "webp" };

export function ImageTool({
  options = [],
  render,
  formats = ["png", "jpeg", "webp"],
  defaultFormat,
  multiple = false,
  accept = "image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif,image/svg+xml",
  storageKey,
  suffix = "-edited",
}: ImageToolProps) {
  const optDefaults = useMemo(() => defaultValues(options), [options]);
  const [savedOpts, setSavedOpts] = useLocalStorageState<Values>(`image:${storageKey ?? "none"}:opts`, optDefaults);
  const [localOpts, setLocalOpts] = useState<Values>(optDefaults);
  const opts = storageKey ? { ...optDefaults, ...savedOpts } : localOpts;
  const setOpt = (k: string, v: unknown) =>
    storageKey ? setSavedOpts((p) => ({ ...optDefaults, ...p, [k]: v })) : setLocalOpts((p) => ({ ...p, [k]: v }));

  const [files, setFiles] = useState<File[]>([]);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [format, setFormat] = useState<ImageFormat>(defaultFormat ?? formats[0]);
  const [quality, setQuality] = useState(90);
  const [outSize, setOutSize] = useState<{ w: number; h: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const optsKey = useDebouncedValue(JSON.stringify(opts), 120);

  useEffect(() => {
    let cancelled = false;
    const first = files[0];
    if (!first) return;
    loadImage(first)
      .then((im) => {
        if (!cancelled) {
          setImg(im);
          setError(null);
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [files]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!img || !canvas) return;
    let cancelled = false;
    Promise.resolve(render(img, JSON.parse(optsKey) as Values, canvas))
      .then(() => {
        if (!cancelled) setOutSize({ w: canvas.width, h: canvas.height });
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message || "Could not render the image with these settings.");
      });
    return () => {
      cancelled = true;
    };
  }, [img, optsKey, render]);

  const encode = async (source: File): Promise<Blob> => {
    const im = await loadImage(source);
    const c = document.createElement("canvas");
    await render(im, opts, c);
    return canvasToBlob(c, MIME[format], format === "png" ? undefined : quality / 100);
  };

  const outName = (f: File) => `${baseName(f.name)}${suffix}.${EXT[format]}`;
  const showQuality = format !== "png";

  return (
    <div className="flex flex-col gap-4">
      {files.length === 0 ? (
        <Dropzone accept={accept} multiple={multiple} maxSizeMB={100} allowPaste onFiles={(fs) => { setImg(null); setFiles(fs); }} hint="PNG, JPG, WebP, GIF, BMP, AVIF or SVG" />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="flex min-h-[260px] items-center justify-center overflow-hidden bg-[conic-gradient(#f4f4f5_25%,#fff_0_50%,#f4f4f5_0_75%,#fff_0)] bg-[length:20px_20px] dark:bg-[conic-gradient(#18181b_25%,#09090b_0_50%,#18181b_0_75%,#09090b_0)]">
            <canvas ref={canvasRef} className="h-auto max-h-[560px] w-auto max-w-full rounded-md shadow-sm" />
          </Card>
          <div className="flex flex-col gap-4">
            {options.length > 0 && (
              <Card>
                <FieldsForm fields={options} values={opts} onChange={setOpt} columns={1} />
              </Card>
            )}
            <Card className="flex flex-col gap-3">
              {formats.length > 1 && (
                <Field label="Format">
                  <Segmented value={format} onChange={setFormat} options={formats.map((f) => ({ value: f, label: f.toUpperCase() }))} />
                </Field>
              )}
              {showQuality && (
                <Field label="Quality">
                  <Slider value={quality} onChange={setQuality} min={10} max={100} format={(v) => `${v}%`} aria-label="Quality" />
                </Field>
              )}
              {img && outSize && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {img.naturalWidth} × {img.naturalHeight} → {outSize.w} × {outSize.h} px · original {formatBytes(files[0].size)}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <DownloadButton variant="primary" size="md" label={files.length > 1 ? "Download first" : "Download"} filename={outName(files[0])} getBlob={() => encode(files[0])} />
                {files.length > 1 && (
                  <DownloadButton
                    size="md"
                    label={`Download all ${files.length} (.zip)`}
                    filename="images.zip"
                    getBlob={async () => zipFiles(await Promise.all(files.map(async (f) => ({ name: outName(f), data: await encode(f) }))))}
                  />
                )}
                <Button size="md" variant="ghost" icon={<RotateCcw />} onClick={() => { setFiles([]); setImg(null); setOutSize(null); setError(null); }}>
                  New image
                </Button>
              </div>
              {files.length > 1 && <p className="text-xs text-zinc-500">Previewing the first of {files.length} images. Settings apply to all.</p>}
            </Card>
          </div>
        </div>
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}
