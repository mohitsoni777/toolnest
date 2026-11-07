"use client";

import { useState } from "react";
import { Minimize2 } from "lucide-react";
import { Alert, Button, Card, Field, Select, Slider, Switch } from "@/components/ui";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { cn } from "@/lib/cn";
import { baseName, sanitizeFilename } from "@/lib/files";
import { formatBytes } from "@/lib/format";
import { loadEditablePdf, pdfBlob, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { canvasCodec, rasterizePdf } from "./browser";
import { ComparePreview } from "./compare-preview";
import { DEFAULT_COMPRESS, savings, type CompressLevel, type CompressSettings } from "./logic";
import { losslessOptimize, recompressImages } from "./optimize";

const LEVELS: { value: CompressLevel; title: string; text: string }[] = [
  { value: "lossless", title: "Lossless", text: "Removes unused data and compresses uncompressed parts. Nothing you see changes." },
  { value: "balanced", title: "Balanced", text: "Also re-encodes large photos as JPEG at a capped resolution. Text stays sharp and selectable." },
  { value: "strong", title: "Strong", text: "Turns every page into a JPEG image. Smallest files, but text is no longer selectable." },
];

const MAX_PX = [
  { value: "1200", label: "1200 px (screen)" },
  { value: "1600", label: "1600 px" },
  { value: "2000", label: "2000 px (good print)" },
  { value: "3000", label: "3000 px" },
  { value: "0", label: "Keep resolution" },
];

const DPI = [
  { value: "72", label: "72 dpi (smallest)" },
  { value: "96", label: "96 dpi (screen)" },
  { value: "110", label: "110 dpi (balanced)" },
  { value: "150", label: "150 dpi (readable print)" },
  { value: "200", label: "200 dpi" },
  { value: "300", label: "300 dpi (print)" },
];

interface Outcome {
  bytes: Uint8Array;
  blob: Blob;
  keptOriginal: boolean;
  details: string;
}

function CompressBody({ loaded }: { loaded: LoadedPdf }) {
  const job = useJob();
  const [saved, setSaved] = useLocalStorageState<CompressSettings>("pdf-compress:settings", DEFAULT_COMPRESS);
  const s = { ...DEFAULT_COMPRESS, ...saved };
  const set = (patch: Partial<CompressSettings>) => {
    setSaved((p) => ({ ...DEFAULT_COMPRESS, ...p, ...patch }));
    setOutcome(null);
  };
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const n = loaded.numPages;
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";

  const run = async () => {
    setOutcome(null);
    const settings = s;
    const result = await job.run<Outcome>(async ({ signal, progress }) => {
      const notes: string[] = [];
      let bytes: Uint8Array;
      if (settings.level === "strong") {
        const r = await rasterizePdf(loaded.doc, loaded.bytes, {
          dpi: settings.dpi,
          quality: settings.pageQuality / 100,
          grayscale: settings.grayscale,
          signal,
          onProgress: (done, total) => progress((done / total) * 95, `Rendering page ${Math.min(done + 1, total)} of ${total}`),
        });
        bytes = r.bytes;
        notes.push(`${n} page${n === 1 ? "" : "s"} rendered at ${settings.dpi} dpi${settings.grayscale ? " in grayscale" : ""}`);
        if (r.reducedDpiPages) notes.push(`${r.reducedDpiPages} very large page${r.reducedDpiPages === 1 ? "" : "s"} rendered at a lower resolution to fit browser limits`);
      } else {
        progress(3, "Reading the PDF");
        const doc = await loadEditablePdf(loaded.bytes);
        if (settings.level === "balanced") {
          const r = await recompressImages(doc, canvasCodec, {
            quality: settings.imageQuality / 100,
            maxPx: settings.maxImagePx,
            signal,
            onProgress: (done, total) => progress(5 + (total ? (done / total) * 75 : 75), total ? `Re-encoding images (${Math.min(done + 1, total)} of ${total})` : "Looking for images"),
          });
          notes.push(r.images ? `${r.recompressed} of ${r.images} image${r.images === 1 ? "" : "s"} re-encoded` : "no images found");
        }
        progress(85, "Removing unused data");
        const o = await losslessOptimize(doc);
        if (o.removed) notes.push(`${o.removed} unused object${o.removed === 1 ? "" : "s"} removed`);
        if (o.compressed) notes.push(`${o.compressed} uncompressed stream${o.compressed === 1 ? "" : "s"} compressed`);
        progress(92, "Saving");
        bytes = await savePdf(doc);
      }
      const keptOriginal = bytes.length >= loaded.bytes.length;
      const finalBytes = keptOriginal ? loaded.bytes : bytes;
      return { bytes: finalBytes, blob: pdfBlob(finalBytes), keptOriginal, details: notes.join(" · ") };
    });
    if (result) setOutcome(result);
  };

  const sv = outcome ? savings(loaded.file.size, outcome.bytes.length) : null;

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div role="radiogroup" aria-label="Compression level" className="grid gap-2 sm:grid-cols-3">
          {LEVELS.map((l) => {
            const active = s.level === l.value;
            return (
              <button
                key={l.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => set({ level: l.value })}
                className={cn(
                  "flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50",
                  active
                    ? "border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900 dark:border-white dark:bg-zinc-900 dark:ring-white"
                    : "border-zinc-200 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600",
                )}
              >
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {l.title}
                  {l.value === "balanced" ? <span className="ml-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">recommended</span> : null}
                </span>
                <span className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{l.text}</span>
              </button>
            );
          })}
        </div>

        {s.level === "balanced" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Image quality" hint="Lower is smaller; 60–80% looks good for most photos.">
              <Slider aria-label="Image quality" value={s.imageQuality} onChange={(imageQuality) => set({ imageQuality })} min={30} max={95} step={1} format={(v) => `${v}%`} />
            </Field>
            <Field label="Maximum image size" htmlFor="compress-maxpx" hint="Longest side of each photo after compression.">
              <Select id="compress-maxpx" value={String(s.maxImagePx)} onChange={(v) => set({ maxImagePx: Number(v) })} options={MAX_PX} />
            </Field>
          </div>
        )}

        {s.level === "strong" && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Resolution" htmlFor="compress-dpi" hint="150 dpi keeps small print readable.">
                <Select id="compress-dpi" value={String(s.dpi)} onChange={(v) => set({ dpi: Number(v) })} options={DPI} />
              </Field>
              <Field label="JPEG quality">
                <Slider aria-label="JPEG quality" value={s.pageQuality} onChange={(pageQuality) => set({ pageQuality })} min={20} max={95} step={1} format={(v) => `${v}%`} />
              </Field>
            </div>
            <Switch checked={s.grayscale} onChange={(grayscale) => set({ grayscale })} label="Convert to grayscale" description="Saves more on scans of black-and-white documents." />
            <Alert tone="warning">
              Strong compression turns pages into pictures: text can no longer be selected, searched or copied, and links and form fields stop working.
            </Alert>
          </>
        )}
      </Card>

      <ActionRow>
        <Button icon={<Minimize2 />} onClick={run} loading={job.busy} disabled={job.busy}>
          Compress PDF
        </Button>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">Original: {formatBytes(loaded.file.size)}</span>
      </ActionRow>
      <JobStatus job={job} />

      {outcome && sv && (
        <>
          {outcome.keptOriginal ? (
            <Alert tone="info" title="Already well compressed">
              The {LEVELS.find((l) => l.value === s.level)?.title.toLowerCase()} result wasn&apos;t smaller than your file, so the original is offered unchanged.
              {s.level !== "strong" ? " Try Balanced or Strong for a smaller file." : " Try a lower resolution or quality."}
            </Alert>
          ) : (
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-zinc-200 p-3 text-center dark:border-zinc-800">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Before</p>
                <p className="font-semibold tabular-nums">{formatBytes(loaded.file.size)}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">After</p>
                <p className="font-semibold tabular-nums">{formatBytes(outcome.bytes.length)}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Saved</p>
                <p className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{Math.round(sv.percent)}%</p>
              </div>
            </div>
          )}
          <ResultPanel
            files={[
              {
                name: outcome.keptOriginal ? `${base}.pdf` : `${base}-compressed.pdf`,
                blob: outcome.blob,
                note: outcome.keptOriginal ? "original, unchanged" : outcome.details,
              },
            ]}
            originalSize={outcome.keptOriginal ? undefined : loaded.file.size}
          />
          {!outcome.keptOriginal && (
            <Card>
              <ComparePreview original={loaded.doc} result={outcome.bytes} numPages={n} />
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export default function CompressPdf() {
  const pdf = usePdfFile({ thumbnails: false });
  return (
    <PdfFileGate pdf={pdf} action="compressed" dropHint="Make PDFs smaller: lossless, balanced or strong compression.">
      {(loaded) => <CompressBody loaded={loaded} />}
    </PdfFileGate>
  );
}
