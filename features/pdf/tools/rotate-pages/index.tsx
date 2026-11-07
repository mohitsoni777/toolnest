"use client";

import { useState } from "react";
import { RotateCcw, RotateCw, Save } from "lucide-react";
import { Alert, Button, Card, Field, NumberInput, Segmented } from "@/components/ui";
import { baseName, sanitizeFilename } from "@/lib/files";
import { isRightAngle } from "@/features/pdf/_shared/pdf-p0-1/geometry";
import { CardAction, PageGrid, PageRangeInput, SelectionBar } from "@/features/pdf/_shared/pdf-p0-1/page-grid";
import { PagePreview } from "@/features/pdf/_shared/pdf-p0-1/page-preview";
import { loadEditablePdf, pdfBlob, removeUnusedObjects, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { pagesLabel } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel, UndoRedo, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { useHistoryState } from "@/features/pdf/_shared/pdf-p0-1/use-history";
import { useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf, type PdfFileState } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { addRotation, changedPages, clearRotation, rotationLabel, type CustomFit, type RotationMap } from "./logic";
import { applyRotations } from "./rotate";

const FITS: { value: CustomFit; label: string }[] = [
  { value: "fit", label: "Keep page size" },
  { value: "expand", label: "Enlarge page" },
];

function RotateBody({ loaded, thumbs, sizes }: { loaded: LoadedPdf; thumbs: PdfFileState["thumbs"]; sizes: PdfFileState["sizes"] }) {
  const job = useJob();
  const n = loaded.numPages;
  const rotations = useHistoryState<RotationMap>({});
  const map = rotations.value;
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [custom, setCustom] = useState<number | null>(2);
  const [fit, setFit] = useState<CustomFit>("fit");
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const [preview, setPreview] = useState<number | null>(null);
  const changed = changedPages(map);
  const hasCustom = changed.some((i) => !isRightAngle(map[i]));
  const targets = selected.size ? [...selected] : Array.from({ length: n }, (_, i) => i);
  const targetText = selected.size ? `${pagesLabel(selected.size)} selected` : "all pages";
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";

  const rotate = (pages: number[], delta: number) => {
    rotations.set((m) => addRotation(m, pages, delta));
    setOutputs([]);
  };
  const customValid = custom !== null && Number.isFinite(custom) && custom !== 0 && Math.abs(custom) < 360;

  const save = async () => {
    setOutputs([]);
    const files = await job.run(async ({ progress }) => {
      progress(5, "Reading the PDF");
      const doc = await loadEditablePdf(loaded.bytes);
      const res = await applyRotations(doc, map, fit, (done, total) => progress(10 + (done / total) * 70, `Rotating page ${done} of ${total}`));
      if (res.custom) await removeUnusedObjects(doc);
      progress(85, "Saving");
      const bytes = await savePdf(doc);
      const parts = [res.simple ? `${pagesLabel(res.simple)} turned` : "", res.custom ? `${pagesLabel(res.custom)} redrawn at a custom angle` : ""].filter(Boolean);
      return [{ name: `${base}-rotated.pdf`, blob: pdfBlob(bytes), note: parts.join(" · ") }];
    });
    if (files) setOutputs(files);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <PageRangeInput id="rotate-pages" label="Pages to rotate" total={n} selected={selected} onChange={setSelected} hint="Leave empty to rotate every page. Click thumbnails or type ranges like 2-4, even." />
        <SelectionBar total={n} selected={selected} onChange={setSelected} />
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Rotate {targetText}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" icon={<RotateCcw />} onClick={() => rotate(targets, 270)}>
              90° left
            </Button>
            <Button variant="outline" icon={<RotateCw />} onClick={() => rotate(targets, 90)}>
              90° right
            </Button>
            <Button variant="outline" onClick={() => rotate(targets, 180)}>
              180°
            </Button>
            <Button variant="outline" onClick={() => rotate(targets, 270)} title="270° clockwise (the same as 90° left)">
              270°
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                rotations.set((m) => clearRotation(m, targets));
                setOutputs([]);
              }}
              disabled={!targets.some((i) => map[i])}
            >
              Clear rotation
            </Button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto] sm:items-end">
          <Field label="Custom angle (clockwise)" htmlFor="rotate-custom" hint="For crooked scans, e.g. 1.5 or -2.">
            <NumberInput id="rotate-custom" value={custom} onChange={setCustom} min={-359} max={359} step={0.5} suffix="°" />
          </Field>
          <Field label="For custom angles">
            <Segmented<CustomFit> aria-label="Page size for custom angles" value={fit} onChange={setFit} options={FITS} />
          </Field>
          <Button
            variant="secondary"
            onClick={() => {
              if (custom !== null && customValid) rotate(targets, custom);
            }}
            disabled={!customValid}
          >
            Apply to {selected.size ? "selected" : "all"}
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <span className="text-xs text-zinc-600 dark:text-zinc-400">{changed.length ? `${pagesLabel(changed.length)} will change` : "No changes yet"}</span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => rotations.set({})} disabled={!changed.length}>
              Reset all
            </Button>
            <UndoRedo canUndo={rotations.canUndo} canRedo={rotations.canRedo} onUndo={rotations.undo} onRedo={rotations.redo} />
          </div>
        </div>
        {hasCustom && (
          <Alert tone="info">
            Pages with a custom angle are redrawn on a new page ({fit === "fit" ? "scaled to fit the original size" : "the page grows to fit"}); their links and form fields are not kept.
          </Alert>
        )}
      </Card>

      <PageGrid
        count={n}
        thumbs={thumbs}
        sizes={sizes}
        selected={selected}
        onSelect={setSelected}
        rotation={(i) => map[i] ?? 0}
        onPreview={setPreview}
        ariaLabel={(i, sel) => `Page ${i + 1}${map[i] ? `, rotated ${rotationLabel(map[i])}` : ""}${sel ? ", selected" : ""}`}
        label={(i) => (
          <>
            <span>Page {i + 1}</span>
            {map[i] ? <span className="rounded bg-blue-50 px-1 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">{rotationLabel(map[i])}</span> : null}
          </>
        )}
        actions={(i) => (
          <>
            <CardAction label={`Rotate page ${i + 1} left`} onClick={() => rotate([i], 270)}>
              <RotateCcw />
            </CardAction>
            <CardAction label={`Rotate page ${i + 1} right`} onClick={() => rotate([i], 90)}>
              <RotateCw />
            </CardAction>
          </>
        )}
      />

      <ActionRow>
        <Button icon={<Save />} onClick={save} loading={job.busy} disabled={!changed.length || job.busy}>
          Save rotated PDF
        </Button>
        {!changed.length && <span className="text-xs text-zinc-500 dark:text-zinc-400">Rotate at least one page first.</span>}
      </ActionRow>
      <JobStatus job={job} />
      <ResultPanel files={outputs} />

      {preview !== null && (
        <PagePreview
          doc={loaded.doc}
          index={preview}
          count={n}
          onIndex={setPreview}
          onClose={() => setPreview(null)}
          rotation={(i) => map[i] ?? 0}
          caption={(i) => (map[i] ? `rotated ${rotationLabel(map[i])}` : "")}
        />
      )}
    </div>
  );
}

export default function RotatePages() {
  const pdf = usePdfFile();
  return (
    <PdfFileGate pdf={pdf} action="rotated" dropHint="Turn all or selected pages by 90°, 180°, 270° or a custom angle.">
      {(loaded) => <RotateBody loaded={loaded} thumbs={pdf.thumbs} sizes={pdf.sizes} />}
    </PdfFileGate>
  );
}
