"use client";

import { useId, useState } from "react";
import { ImageIcon, Stamp } from "lucide-react";
import { Alert, Button, Card } from "@/components/ui";
import { FieldsForm, num, str, type FieldDef, type Values } from "@/components/tool-kit";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { useObjectUrl } from "@/hooks/useObjectUrl";
import { baseName, canvasToBlob, imageToCanvas, loadImage, sanitizeFilename } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { FontPicker, type CustomFont } from "@/features/pdf/_shared/pdf-p0-1/font-picker";
import { isFontChoice } from "@/features/pdf/_shared/pdf-p0-1/fonts";
import { LivePreview } from "@/features/pdf/_shared/pdf-p0-1/live-preview";
import { loadEditablePdf, pdfBlob, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { pagesLabel } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { POSITION_OPTIONS, type WatermarkPosition } from "./logic";
import { DEFAULT_WATERMARK, settingsProblem, stampWatermark, type WatermarkImage, type WatermarkSettings } from "./stamp-watermark";

const isCorner = (v: Values) => v.position !== "center" && v.position !== "tile";

const kindField: FieldDef[] = [
  {
    type: "segmented",
    key: "kind",
    label: "Watermark",
    default: "text",
    width: "full",
    options: [
      { value: "text", label: "Text" },
      { value: "image", label: "Image / logo" },
    ],
  },
  { type: "text", key: "text", label: "Text", default: DEFAULT_WATERMARK.text, maxLength: 120, width: "full", showIf: (v) => v.kind !== "image" },
  { type: "color", key: "color", label: "Color", default: DEFAULT_WATERMARK.color, showIf: (v) => v.kind !== "image" },
];

const layoutFields: FieldDef[] = [
  { type: "slider", key: "sizePct", label: "Size (share of page width)", default: DEFAULT_WATERMARK.sizePct, min: 5, max: 100, step: 1, suffix: "%" },
  { type: "slider", key: "opacity", label: "Opacity", default: DEFAULT_WATERMARK.opacity, min: 5, max: 100, step: 1, suffix: "%" },
  { type: "slider", key: "angle", label: "Rotation (counter-clockwise)", default: DEFAULT_WATERMARK.angle, min: -180, max: 180, step: 1, suffix: "°" },
  { type: "select", key: "position", label: "Position", default: DEFAULT_WATERMARK.position, options: POSITION_OPTIONS },
  { type: "slider", key: "spacingPct", label: "Gap between tiles", default: DEFAULT_WATERMARK.spacingPct, min: 10, max: 300, step: 5, suffix: "%", showIf: (v) => v.position === "tile" },
  { type: "number", key: "marginMm", label: "Distance from the edge", default: DEFAULT_WATERMARK.marginMm, min: 0, max: 100, suffix: "mm", showIf: isCorner },
  {
    type: "segmented",
    key: "layer",
    label: "Layer",
    default: DEFAULT_WATERMARK.layer,
    options: [
      { value: "over", label: "Over content" },
      { value: "under", label: "Behind content" },
    ],
    hint: "Behind looks cleaner on text pages but is hidden by opaque scans.",
  },
  { type: "text", key: "pages", label: "Pages", default: "", placeholder: "All pages", optional: true, hint: "e.g. 1, 3-5 or odd" },
];

const POSITIONS = POSITION_OPTIONS.map((p) => p.value);

function toSettings(v: Values): WatermarkSettings {
  const position = str(v, "position");
  const font = str(v, "font");
  return {
    kind: str(v, "kind") === "image" ? "image" : "text",
    text: str(v, "text"),
    font: isFontChoice(font) ? font : DEFAULT_WATERMARK.font,
    color: str(v, "color", DEFAULT_WATERMARK.color),
    sizePct: num(v, "sizePct", DEFAULT_WATERMARK.sizePct),
    opacity: num(v, "opacity", DEFAULT_WATERMARK.opacity),
    angle: num(v, "angle", DEFAULT_WATERMARK.angle),
    position: (POSITIONS as string[]).includes(position) ? (position as WatermarkPosition) : "center",
    spacingPct: num(v, "spacingPct", DEFAULT_WATERMARK.spacingPct),
    marginMm: num(v, "marginMm", DEFAULT_WATERMARK.marginMm),
    layer: str(v, "layer") === "under" ? "under" : "over",
    pages: str(v, "pages"),
  };
}

/** PNG and JPEG are embedded as-is; other formats are converted to PNG first. */
async function readImage(file: File): Promise<WatermarkImage> {
  const img = await loadImage(file);
  const width = img.naturalWidth || 1000;
  const height = img.naturalHeight || 1000;
  if (file.type === "image/png" || file.type === "image/jpeg") {
    return { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()), format: file.type === "image/png" ? "png" : "jpg", width, height, preview: file };
  }
  const canvas = imageToCanvas(img, Math.min(width, 4000), Math.min(height, (4000 * height) / width));
  const blob = await canvasToBlob(canvas, "image/png");
  return { name: file.name, bytes: new Uint8Array(await blob.arrayBuffer()), format: "png", width: canvas.width, height: canvas.height, preview: blob };
}

const DEFAULT_VALUES: Values = { ...DEFAULT_WATERMARK };

function ImagePicker({ image, onImage }: { image: WatermarkImage | null; onImage: (img: WatermarkImage | null, error?: string) => void }) {
  const id = useId();
  const url = useObjectUrl(image?.preview ?? null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="flex size-14 items-center justify-center overflow-hidden rounded-lg border border-zinc-200 bg-[conic-gradient(#e4e4e7_25%,transparent_0_50%,#e4e4e7_0_75%,transparent_0)] bg-[length:12px_12px] dark:border-zinc-800">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="max-h-full max-w-full object-contain" />
        ) : (
          <ImageIcon className="size-5 text-zinc-400" aria-hidden />
        )}
      </span>
      <div className="flex flex-col gap-1">
        <label
          htmlFor={id}
          className="inline-flex h-8 w-fit cursor-pointer items-center rounded-[10px] border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50 focus-within:ring-2 focus-within:ring-blue-500/50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-900"
        >
          {image ? "Choose another image" : "Choose an image"}
          <input
            id={id}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try {
                onImage(await readImage(f));
              } catch (err) {
                onImage(null, err instanceof Error ? err.message : "This image could not be opened.");
              }
            }}
          />
        </label>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {image ? `${image.name} · ${image.width}×${image.height}px · ${formatBytes(image.bytes.length)}` : "A PNG with a transparent background works best."}
        </span>
      </div>
    </div>
  );
}

function WatermarkBody({ loaded }: { loaded: LoadedPdf }) {
  const job = useJob();
  const n = loaded.numPages;
  const [values, setValues] = useLocalStorageState<Values>("pdf-watermark:settings", DEFAULT_VALUES);
  const v = { ...DEFAULT_VALUES, ...values };
  const s = toSettings(v);
  const [image, setImage] = useState<WatermarkImage | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [customFont, setCustomFont] = useState<CustomFont | null>(null);
  const [page, setPage] = useState(0);
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const fontMissing = s.kind === "text" && s.font === "custom" && !customFont ? "Upload the font file to use, or pick a built-in font." : null;
  const problem = fontMissing ?? settingsProblem(s, image, n);
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";

  const update = (k: string, val: unknown) => {
    setValues((p) => ({ ...DEFAULT_VALUES, ...p, [k]: val }));
    setOutputs([]);
  };

  const run = async () => {
    setOutputs([]);
    const settings = s;
    const img = image;
    const fontBytes = customFont?.bytes ?? null;
    const files = await job.run(async ({ progress }) => {
      progress(10, "Reading the PDF");
      const doc = await loadEditablePdf(loaded.bytes);
      progress(40, "Adding the watermark");
      const count = await stampWatermark(doc, settings, { image: img, customFont: fontBytes, totalPages: n });
      progress(75, "Saving");
      return [{ name: `${base}-watermarked.pdf`, blob: pdfBlob(await savePdf(doc)), note: `${pagesLabel(count)} watermarked` }];
    });
    if (files) setOutputs(files);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-4">
          <FieldsForm fields={kindField} values={v} onChange={update} />
          {s.kind === "text" ? (
            <FontPicker value={s.font} onChange={(f) => update("font", f)} font={customFont} onFont={setCustomFont} />
          ) : (
            <ImagePicker
              image={image}
              onImage={(img, err) => {
                setImage(img);
                setImageError(err ?? null);
                setOutputs([]);
              }}
            />
          )}
          {imageError && <Alert tone="error">{imageError}</Alert>}
          <FieldsForm fields={layoutFields} values={v} onChange={update} />
        </Card>
        <Card>
          <LivePreview
            bytes={loaded.bytes}
            numPages={n}
            page={page}
            onPage={setPage}
            version={`${JSON.stringify(s)}|${image ? `${image.name}:${image.bytes.length}` : ""}|${customFont?.name ?? ""}`}
            apply={async (doc, _p, index) => {
              if (problem) throw new Error(problem);
              await stampWatermark(doc, s, { image, customFont: customFont?.bytes ?? null, totalPages: n, previewIndex: index });
            }}
          />
        </Card>
      </div>

      {problem ? <Alert tone="warning">{problem}</Alert> : null}
      <ActionRow>
        <Button icon={<Stamp />} onClick={run} loading={job.busy} disabled={Boolean(problem) || job.busy}>
          Add watermark
        </Button>
      </ActionRow>
      <JobStatus job={job} />
      <ResultPanel files={outputs} originalSize={loaded.file.size} />
    </div>
  );
}

export default function AddWatermark() {
  const pdf = usePdfFile({ thumbnails: false });
  return (
    <PdfFileGate pdf={pdf} action="watermarked" dropHint="Stamp text or a logo on every page, with a live preview.">
      {(loaded) => <WatermarkBody loaded={loaded} />}
    </PdfFileGate>
  );
}
