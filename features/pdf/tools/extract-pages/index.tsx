"use client";

import { useState } from "react";
import { FileOutput } from "lucide-react";
import { Button, Card, Field, Segmented } from "@/components/ui";
import { baseName, sanitizeFilename } from "@/lib/files";
import { PageGrid, PageRangeInput, SelectionBar } from "@/features/pdf/_shared/pdf-p0-1/page-grid";
import { PagePreview } from "@/features/pdf/_shared/pdf-p0-1/page-preview";
import { copyPagesToNewDoc, loadEditablePdf, pdfBlob, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { pagesLabel } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { nextTick, throwIfAborted, useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf, type PdfFileState } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { extractFileName, extractGroups, selectionProblem, type ExtractMode } from "./logic";

const MODES: { value: ExtractMode; label: string }[] = [
  { value: "single", label: "One PDF" },
  { value: "separate", label: "One file per page" },
];

function ExtractBody({ loaded, thumbs, sizes }: { loaded: LoadedPdf; thumbs: PdfFileState["thumbs"]; sizes: PdfFileState["sizes"] }) {
  const job = useJob();
  const n = loaded.numPages;
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [mode, setMode] = useState<ExtractMode>("single");
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const [preview, setPreview] = useState<number | null>(null);
  const problem = selectionProblem(selected.size, n);
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";

  const change = (next: Set<number>) => {
    setSelected(next);
    setOutputs([]);
  };

  const extract = async () => {
    setOutputs([]);
    const groups = extractGroups(selected, mode);
    const files = await job.run(async ({ signal, progress }) => {
      const src = await loadEditablePdf(loaded.bytes);
      const out: OutputFile[] = [];
      for (let i = 0; i < groups.length; i++) {
        throwIfAborted(signal);
        progress((i / groups.length) * 100, groups.length > 1 ? `Saving page ${groups[i][0] + 1}` : "Copying pages");
        const doc = await copyPagesToNewDoc(src, groups[i]);
        out.push({ name: extractFileName(base, groups[i], n), blob: pdfBlob(await savePdf(doc)), note: pagesLabel(groups[i].length) });
        await nextTick();
      }
      return out;
    });
    if (files) setOutputs(files);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <PageRangeInput id="extract-pages" label="Pages to extract" total={n} selected={selected} onChange={change} />
          <Field label="Save as">
            <Segmented<ExtractMode> aria-label="Save as" value={mode} onChange={(m) => { setMode(m); setOutputs([]); }} options={MODES} />
          </Field>
        </div>
        <SelectionBar total={n} selected={selected} onChange={change} />
      </Card>

      <PageGrid count={n} thumbs={thumbs} sizes={sizes} selected={selected} onSelect={change} onPreview={setPreview} ariaLabel={(i, sel) => `Page ${i + 1}${sel ? ", selected" : ""}`} />

      <ActionRow>
        <Button icon={<FileOutput />} onClick={extract} loading={job.busy} disabled={Boolean(problem) || job.busy}>
          {selected.size ? `Extract ${pagesLabel(selected.size)}` : "Extract pages"}
        </Button>
        {problem && selected.size === 0 ? <span className="text-xs text-zinc-500 dark:text-zinc-400">{problem}</span> : null}
      </ActionRow>
      <JobStatus job={job} />
      <ResultPanel files={outputs} zipName={`${base}-pages.zip`} />

      {preview !== null && (
        <PagePreview
          doc={loaded.doc}
          index={preview}
          count={n}
          onIndex={setPreview}
          onClose={() => setPreview(null)}
          caption={(i) => (selected.has(i) ? "selected" : "not selected")}
        />
      )}
    </div>
  );
}

export default function ExtractPages() {
  const pdf = usePdfFile();
  return (
    <PdfFileGate pdf={pdf} action="used to extract pages" dropHint="Pick pages with thumbnails or ranges and save them as a new PDF.">
      {(loaded) => <ExtractBody loaded={loaded} thumbs={pdf.thumbs} sizes={pdf.sizes} />}
    </PdfFileGate>
  );
}
