"use client";

import { useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { ChevronLeft, ChevronRight, Crop, ScanSearch } from "lucide-react";
import { Alert, Button, Card, Field, NumberInput, Segmented, Switch } from "@/components/ui";
import { baseName, sanitizeFilename } from "@/lib/files";
import { renderPage } from "@/lib/pdf";
import { describePageSize, marginsToVisualRect, mmToPt, ptToMm, type Margins } from "@/features/pdf/_shared/pdf-p0-1/geometry";
import { PageGrid, PageRangeInput, SelectionBar } from "@/features/pdf/_shared/pdf-p0-1/page-grid";
import { cropPageToVisualRect, loadEditablePdf, pdfBlob, savePdf, visualPageSize } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { formatPageRanges, pagesLabel } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { throwIfAborted, useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf, type PdfFileState } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { CropEditor } from "./crop-editor";
import { boundsToMargins, contentBounds, isZeroMargins, MIN_CROP, roundMargins, ZERO_MARGINS } from "./logic";

type Scope = "all" | "selected";

/** Margins that keep the printed area of a page plus `pad` points; null for a blank page. */
async function detectMargins(doc: PDFDocumentProxy, index: number, pad: number): Promise<Margins | null> {
  const page = await doc.getPage(index + 1);
  const vp = page.getViewport({ scale: 1 });
  const canvas = await renderPage(page, 700 / Math.max(vp.width, vp.height));
  page.cleanup();
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const b = contentBounds(data, canvas.width, canvas.height);
  const m = b ? boundsToMargins(b, canvas.width, canvas.height, vp.width, vp.height, pad) : null;
  canvas.width = 0;
  canvas.height = 0;
  return m;
}

const SIDES: { key: keyof Margins; label: string }[] = [
  { key: "top", label: "Top" },
  { key: "bottom", label: "Bottom" },
  { key: "left", label: "Left" },
  { key: "right", label: "Right" },
];

function CropBody({ loaded, thumbs, sizes }: { loaded: LoadedPdf; thumbs: PdfFileState["thumbs"]; sizes: PdfFileState["sizes"] }) {
  const job = useJob();
  const n = loaded.numPages;
  const [margins, setMargins] = useState<Margins>(ZERO_MARGINS);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<{ width: number; height: number } | null>(null);
  const [scope, setScope] = useState<Scope>("all");
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [mediaBox, setMediaBox] = useState(true);
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";
  const targets = scope === "all" ? Array.from({ length: n }, (_, i) => i) : [...selected].sort((a, b) => a - b);
  const rect = pageSize ? marginsToVisualRect(pageSize.width, pageSize.height, margins, MIN_CROP) : null;
  const problem = isZeroMargins(margins)
    ? "Drag the edges of the blue box, type margins, or use Detect margins."
    : pageSize && !rect
      ? "The margins leave no room on this page. Make them smaller."
      : targets.length === 0
        ? "Select the pages to crop."
        : null;

  const change = (m: Margins) => {
    setMargins(roundMargins(m));
    setOutputs([]);
  };
  const setSide = (key: keyof Margins, mm: number | null) => change({ ...margins, [key]: Math.max(0, mmToPt(mm ?? 0)) });

  const detect = async () => {
    const scan = scope === "all" ? targets : targets.length ? targets : [page];
    // Sample up to 40 pages evenly so very long documents stay quick.
    const step = Math.max(1, Math.ceil(scan.length / 40));
    const sample = scan.filter((_, i) => i % step === 0);
    const found = await job.run(async ({ signal, progress }) => {
      let acc: Margins | null = null;
      for (let k = 0; k < sample.length; k++) {
        throwIfAborted(signal);
        progress((k / sample.length) * 100, `Scanning page ${sample[k] + 1}`);
        const m = await detectMargins(loaded.doc, sample[k], mmToPt(2));
        if (!m) continue;
        acc = acc
          ? { top: Math.min(acc.top, m.top), right: Math.min(acc.right, m.right), bottom: Math.min(acc.bottom, m.bottom), left: Math.min(acc.left, m.left) }
          : m;
      }
      if (!acc) throw new Error("No content was found to crop around; the pages look blank.");
      return acc;
    });
    if (found) change(found);
  };

  const run = async () => {
    setOutputs([]);
    const m = margins;
    const list = targets;
    const files = await job.run(async ({ signal, progress }) => {
      progress(5, "Reading the PDF");
      const doc = await loadEditablePdf(loaded.bytes);
      const tooSmall: number[] = [];
      const rects = list.map((i) => {
        const s = visualPageSize(doc.getPage(i));
        const r = marginsToVisualRect(s.width, s.height, m, MIN_CROP);
        if (!r) tooSmall.push(i + 1);
        return r;
      });
      if (tooSmall.length) throw new Error(`The margins are larger than page ${formatPageRanges(tooSmall)}. Make them smaller or crop those pages separately.`);
      for (let k = 0; k < list.length; k++) {
        throwIfAborted(signal);
        const r = rects[k];
        if (r) cropPageToVisualRect(doc.getPage(list[k]), r, { mediaBox });
        if (k % 20 === 0) progress(10 + (k / list.length) * 70, `Cropping page ${list[k] + 1}`);
      }
      progress(85, "Saving");
      return [{ name: `${base}-cropped.pdf`, blob: pdfBlob(await savePdf(doc)), note: `${pagesLabel(list.length)} cropped` }];
    });
    if (files) setOutputs(files);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Card className="flex flex-col items-center gap-3">
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Drag the box or its handles</span>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" icon={<ChevronLeft />} aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)} />
              <span className="min-w-[4.5rem] text-center text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                Page {page + 1} / {n}
              </span>
              <Button size="sm" variant="ghost" icon={<ChevronRight />} aria-label="Next page" disabled={page >= n - 1} onClick={() => setPage(page + 1)} />
            </div>
          </div>
          <CropEditor doc={loaded.doc} pageIndex={page} margins={margins} onChange={change} onPageSize={setPageSize} />
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            {SIDES.map(({ key, label }) => (
              <Field key={key} label={label} htmlFor={`crop-${key}`}>
                <NumberInput
                  id={`crop-${key}`}
                  value={Math.round(ptToMm(margins[key]) * 10) / 10}
                  onChange={(mm) => setSide(key, mm)}
                  min={0}
                  step={1}
                  suffix="mm"
                  allowNegative={false}
                />
              </Field>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" icon={<ScanSearch />} onClick={detect} disabled={job.busy}>
              Detect margins
            </Button>
            <Button variant="ghost" onClick={() => change(ZERO_MARGINS)} disabled={isZeroMargins(margins)}>
              Reset
            </Button>
          </div>
          {pageSize && (
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Page {page + 1}: {describePageSize(pageSize.width, pageSize.height)}
              {rect && !isZeroMargins(margins) ? (
                <>
                  <br />
                  After cropping: {Math.round(ptToMm(rect.width))} × {Math.round(ptToMm(rect.height))} mm
                </>
              ) : null}
            </p>
          )}
          <Field label="Crop">
            <Segmented<Scope>
              aria-label="Pages to crop"
              value={scope}
              onChange={(v) => {
                setScope(v);
                setOutputs([]);
              }}
              options={[
                { value: "all", label: "All pages" },
                { value: "selected", label: "Selected pages" },
              ]}
            />
          </Field>
          <Switch
            checked={mediaBox}
            onChange={setMediaBox}
            label="Also change the page size"
            description="Recommended. Off only hides the outside area (CropBox) and keeps the original paper size."
          />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Cropping hides everything outside the box; the hidden content stays inside the file. Use a redaction tool to remove sensitive information.
          </p>
        </Card>
      </div>

      {scope === "selected" && (
        <Card className="flex flex-col gap-3">
          <PageRangeInput id="crop-pages" label="Pages to crop" total={n} selected={selected} onChange={setSelected} />
          <SelectionBar total={n} selected={selected} onChange={setSelected} />
          <PageGrid count={n} thumbs={thumbs} sizes={sizes} selected={selected} onSelect={setSelected} onPreview={setPage} ariaLabel={(i, sel) => `Page ${i + 1}${sel ? ", selected" : ""}`} />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">The magnifier opens a page in the crop editor above.</p>
        </Card>
      )}

      {problem && !isZeroMargins(margins) ? <Alert tone="warning">{problem}</Alert> : null}
      <ActionRow>
        <Button icon={<Crop />} onClick={run} loading={job.busy} disabled={Boolean(problem) || job.busy}>
          Crop {scope === "all" ? "all pages" : targets.length ? pagesLabel(targets.length) : "pages"}
        </Button>
        {problem && isZeroMargins(margins) ? <span className="text-xs text-zinc-500 dark:text-zinc-400">{problem}</span> : null}
      </ActionRow>
      <JobStatus job={job} />
      <ResultPanel files={outputs} />
    </div>
  );
}

export default function CropPdf() {
  const pdf = usePdfFile();
  return (
    <PdfFileGate pdf={pdf} action="cropped" dropHint="Drag a crop box over a page, then apply it to all or selected pages.">
      {(loaded) => <CropBody loaded={loaded} thumbs={pdf.thumbs} sizes={pdf.sizes} />}
    </PdfFileGate>
  );
}
