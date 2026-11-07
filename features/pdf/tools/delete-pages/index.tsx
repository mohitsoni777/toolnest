"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { baseName, sanitizeFilename } from "@/lib/files";
import { PageGrid, PageRangeInput, SelectionBar } from "@/features/pdf/_shared/pdf-p0-1/page-grid";
import { PagePreview } from "@/features/pdf/_shared/pdf-p0-1/page-preview";
import { deletePagesInPlace, loadEditablePdf, pdfBlob, removeUnusedObjects, savePdf } from "@/features/pdf/_shared/pdf-p0-1/pdf-doc";
import { formatPageRanges } from "@/features/pdf/_shared/pdf-p0-1/ranges";
import { ActionRow, JobStatus, PdfFileGate, ResultPanel, UndoRedo, type OutputFile } from "@/features/pdf/_shared/pdf-p0-1/ui";
import { useHistoryState } from "@/features/pdf/_shared/pdf-p0-1/use-history";
import { useJob } from "@/features/pdf/_shared/pdf-p0-1/use-job";
import { usePdfFile, type LoadedPdf, type PdfFileState } from "@/features/pdf/_shared/pdf-p0-1/use-pdf-file";
import { deleteProblem, deleteSummary, keptPages } from "./logic";

const EMPTY: ReadonlySet<number> = new Set<number>();

function DeleteBody({ loaded, thumbs, sizes }: { loaded: LoadedPdf; thumbs: PdfFileState["thumbs"]; sizes: PdfFileState["sizes"] }) {
  const job = useJob();
  const n = loaded.numPages;
  const marks = useHistoryState<ReadonlySet<number>>(EMPTY);
  const marked = marks.value;
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const [preview, setPreview] = useState<number | null>(null);
  const problem = deleteProblem(marked.size, n);
  const base = sanitizeFilename(baseName(loaded.file.name)) || "document";

  const change = (next: Set<number>) => {
    marks.set(next);
    setOutputs([]);
  };

  const run = async () => {
    setOutputs([]);
    const toDelete = [...marked];
    const files = await job.run(async ({ progress }) => {
      progress(10, "Reading the PDF");
      const doc = await loadEditablePdf(loaded.bytes);
      progress(40, "Removing pages");
      deletePagesInPlace(doc, toDelete);
      await removeUnusedObjects(doc);
      progress(70, "Saving");
      const bytes = await savePdf(doc);
      const kept = keptPages(n, toDelete);
      return [{ name: `${base}-pages-removed.pdf`, blob: pdfBlob(bytes), note: `kept pages ${formatPageRanges(kept)}` }];
    });
    if (files) setOutputs(files);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <PageRangeInput
          id="delete-pages"
          label="Pages to delete"
          total={n}
          selected={marked}
          onChange={change}
          hint="Click thumbnails to mark pages, or type ranges like 2, 5-7, last."
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SelectionBar total={n} selected={marked} onChange={change} noun="marked" />
          <UndoRedo canUndo={marks.canUndo} canRedo={marks.canRedo} onUndo={marks.undo} onRedo={marks.redo} />
        </div>
      </Card>

      <PageGrid
        count={n}
        thumbs={thumbs}
        sizes={sizes}
        selected={marked}
        onSelect={change}
        mark="delete"
        onPreview={setPreview}
        ariaLabel={(i, sel) => `Page ${i + 1}${sel ? ", marked for deletion" : ""}`}
      />

      <ActionRow>
        <Button variant="danger" icon={<Trash2 />} onClick={run} loading={job.busy} disabled={Boolean(problem) || job.busy}>
          {marked.size ? `Delete ${marked.size} page${marked.size === 1 ? "" : "s"}` : "Delete pages"}
        </Button>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">{problem ?? deleteSummary(marked.size, n)}</span>
      </ActionRow>
      <JobStatus job={job} />
      <ResultPanel files={outputs} originalSize={loaded.file.size} />

      {preview !== null && (
        <PagePreview
          doc={loaded.doc}
          index={preview}
          count={n}
          onIndex={setPreview}
          onClose={() => setPreview(null)}
          caption={(i) => (marked.has(i) ? "marked for deletion" : "")}
        />
      )}
    </div>
  );
}

export default function DeletePages() {
  const pdf = usePdfFile();
  return (
    <PdfFileGate pdf={pdf} action="used to delete pages" dropHint="Mark the pages to remove, then download the shorter PDF.">
      {(loaded) => <DeleteBody loaded={loaded} thumbs={pdf.thumbs} sizes={pdf.sizes} />}
    </PdfFileGate>
  );
}
